import QRCode from "qrcode";
import { db } from "../../prisma/db.js";
import { AppError } from "../../utils/apiError.js";
import {
  decryptSecret,
  encryptSecret,
  maskSecret,
} from "../../utils/crypto.js";
import {
  resolveInvoiceBranding,
  resolveTenantFeatures,
} from "../../utils/featureFlags.js";
import { generateBrandedInvoicePdfBuffer } from "../../utils/invoicePdf.js";
import { paginate } from "../../utils/pagination.js";
import {
  RULE_TYPES,
  type RuleType,
  type SendTestMessageInput,
  type UpdateConfigInput,
  type UpsertTemplateInput,
} from "./automation.schema.js";
import {
  ensureMetaWhatsappTemplate,
  fetchMetaWhatsappTemplates,
  sendMetaWhatsappDocument,
  sendMetaWhatsappImage,
  sendMetaWhatsappMessage,
} from "./providers/metaCloud.provider.js";

export type AutomationRulesConfig = {
  [key: string]: boolean | number;
  welcome: boolean;
  paymentReceipt: boolean;
  memberCard: boolean;
  expiryReminder: boolean;
  expiryDaysBefore: number;
  feeReminder: boolean;
  feeReminderCooldownDays: number;
  leadFollowup: boolean;
};

export const DEFAULT_RULES: AutomationRulesConfig = {
  welcome: true,
  paymentReceipt: true,
  memberCard: true,
  expiryReminder: true,
  expiryDaysBefore: 3,
  feeReminder: true,
  feeReminderCooldownDays: 7,
  leadFollowup: true,
};

export const DEFAULT_TEMPLATES: Record<
  RuleType,
  { metaTemplateName: string; languageCode: string; bodyText: string }
> = {
  WELCOME: {
    metaTemplateName: "",
    languageCode: "en",
    bodyText:
      "Welcome to {{gym_name}}, {{member_name}}! Your {{plan_name}} membership is active until {{expiry_date}}. Stay consistent!",
  },
  PAYMENT_RECEIPT: {
    metaTemplateName: "",
    languageCode: "en",
    bodyText:
      "Hi {{member_name}}, we received ₹{{amount_paid}} at {{gym_name}} (Receipt: {{invoice_no}}). Remaining balance: ₹{{amount_due}}.",
  },
  EXPIRY_REMINDER: {
    metaTemplateName: "",
    languageCode: "en",
    bodyText:
      "Hi {{member_name}}, your {{gym_name}} membership ({{plan_name}}) expires on {{expiry_date}}. Please renew on time to avoid interruption.",
  },
  FEE_REMINDER: {
    metaTemplateName: "",
    languageCode: "en",
    bodyText:
      "Hi {{member_name}}, gentle reminder from {{gym_name}}: ₹{{amount_due}} is pending on your membership. Please clear it at your convenience.",
  },
  LEAD_FOLLOWUP: {
    metaTemplateName: "",
    languageCode: "en",
    bodyText:
      "Hi {{member_name}}, thanks for your enquiry at {{gym_name}}! Your {{plan_name}} trial & membership options are ready. Visit or reply to get started!",
  },
  MEMBER_CARD: {
    metaTemplateName: "",
    languageCode: "en",
    bodyText:
      "{{gym_name}} Digital Member Pass — {{member_name}} | ID: {{member_id}} | Status: {{status}} | Valid Till: {{expiry_date}} | Powered by DumbleBee",
  },
};

function resolveRules(raw: unknown): AutomationRulesConfig {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ...DEFAULT_RULES };
  }
  const o = raw as Record<string, unknown>;
  return {
    welcome: typeof o.welcome === "boolean" ? o.welcome : DEFAULT_RULES.welcome,
    paymentReceipt:
      typeof o.paymentReceipt === "boolean"
        ? o.paymentReceipt
        : DEFAULT_RULES.paymentReceipt,
    memberCard:
      typeof o.memberCard === "boolean"
        ? o.memberCard
        : DEFAULT_RULES.memberCard,
    expiryReminder:
      typeof o.expiryReminder === "boolean"
        ? o.expiryReminder
        : DEFAULT_RULES.expiryReminder,
    expiryDaysBefore:
      typeof o.expiryDaysBefore === "number" && o.expiryDaysBefore >= 1
        ? o.expiryDaysBefore
        : DEFAULT_RULES.expiryDaysBefore,
    feeReminder:
      typeof o.feeReminder === "boolean"
        ? o.feeReminder
        : DEFAULT_RULES.feeReminder,
    feeReminderCooldownDays:
      typeof o.feeReminderCooldownDays === "number" &&
      o.feeReminderCooldownDays >= 1
        ? o.feeReminderCooldownDays
        : DEFAULT_RULES.feeReminderCooldownDays,
    leadFollowup:
      typeof o.leadFollowup === "boolean"
        ? o.leadFollowup
        : DEFAULT_RULES.leadFollowup,
  };
}

function renderTemplate(
  bodyText: string,
  vars: Record<string, string | number | undefined | null>
): string {
  return bodyText.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => {
    const val = vars[key];
    return val !== undefined && val !== null ? String(val) : "";
  });
}

function formatDate(d: Date | string | null | undefined): string {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export async function getAutomationState(tenantId: string) {
  const [tenant, config, customTemplates, logs] = await Promise.all([
    db.orm.public.Tenant.where({ id: tenantId }).first(),
    db.orm.public.WhatsappConfig.where({ tenantId }).first(),
    db.orm.public.WhatsappTemplate.where({ tenantId }).all(),
    db.orm.public.AutomationLog.where({ tenantId }).all(),
  ]);

  let metaStatusMap: Record<string, string> = {};
  if (config?.wabaId?.trim() && config?.encryptedAccessToken) {
    try {
      const accessToken = decryptSecret(config.encryptedAccessToken);
      metaStatusMap = await fetchMetaWhatsappTemplates({
        wabaId: config.wabaId.trim(),
        accessToken,
      });
    } catch {
      metaStatusMap = {};
    }
  }

  const features = resolveTenantFeatures(tenant?.features);
  const templateMap = new Map(customTemplates.map((t) => [t.ruleType, t]));
  const templates = RULE_TYPES.filter((ruleType) => {
    if (ruleType === "MEMBER_CARD") return features.idCards;
    if (ruleType === "LEAD_FOLLOWUP") return features.leadsCrm;
    return true;
  }).map((ruleType) => {
    const custom = templateMap.get(ruleType);
    const fallback = DEFAULT_TEMPLATES[ruleType];
    const metaTemplateName =
      custom?.metaTemplateName ?? fallback.metaTemplateName;
    const languageCode = custom?.languageCode ?? fallback.languageCode;
    const metaStatus = metaTemplateName
      ? (metaStatusMap[`${metaTemplateName}:${languageCode}`] ?? null)
      : null;
    return {
      ruleType,
      metaTemplateName,
      languageCode,
      bodyText: custom?.bodyText ?? fallback.bodyText,
      isActive: custom?.isActive ?? true,
      isCustom: Boolean(custom),
      metaStatus,
    };
  });

  return {
    config: {
      isEnabled: config?.isEnabled ?? false,
      phoneNumberId: config?.phoneNumberId ?? "",
      wabaId: config?.wabaId ?? "",
      hasAccessToken: Boolean(config?.encryptedAccessToken),
      maskedAccessToken: maskSecret(config?.encryptedAccessToken),
      rules: resolveRules(config?.rules),
      lastTestedAt: config?.lastTestedAt ?? null,
    },
    templates,
    recentLogs: logs
      .sort(
        (a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime()
      )
      .slice(0, 20),
  };
}

export async function updateWhatsappConfig(
  tenantId: string,
  input: UpdateConfigInput
) {
  const existing = await db.orm.public.WhatsappConfig.where({
    tenantId,
  }).first();

  const nextRules = input.rules
    ? { ...resolveRules(existing?.rules), ...input.rules }
    : resolveRules(existing?.rules);

  const encryptedAccessToken = input.accessToken?.trim()
    ? encryptSecret(input.accessToken.trim())
    : (existing?.encryptedAccessToken ?? null);

  const effectivePhoneNumberId =
    input.phoneNumberId !== undefined
      ? input.phoneNumberId.trim() || null
      : (existing?.phoneNumberId ?? null);

  if (
    input.isEnabled === true &&
    (!effectivePhoneNumberId || !encryptedAccessToken)
  ) {
    throw new AppError(
      "Please configure Meta Phone Number ID and Access Token before enabling automation",
      400
    );
  }

  if (!existing) {
    await db.orm.public.WhatsappConfig.create({
      tenantId,
      isEnabled: input.isEnabled ?? false,
      phoneNumberId: input.phoneNumberId?.trim() || null,
      wabaId: input.wabaId?.trim() || null,
      encryptedAccessToken,
      rules: nextRules,
    });
  } else {
    await db.orm.public.WhatsappConfig.where({ tenantId }).update({
      ...(input.isEnabled !== undefined ? { isEnabled: input.isEnabled } : {}),
      ...(input.phoneNumberId !== undefined
        ? { phoneNumberId: input.phoneNumberId.trim() || null }
        : {}),
      ...(input.wabaId !== undefined
        ? { wabaId: input.wabaId.trim() || null }
        : {}),
      ...(input.accessToken?.trim() ? { encryptedAccessToken } : {}),
      rules: nextRules,
    });
  }

  return getAutomationState(tenantId);
}

export async function upsertWhatsappTemplate(
  tenantId: string,
  ruleType: RuleType,
  input: UpsertTemplateInput
) {
  const normalizedName = input.metaTemplateName.trim().toLowerCase();
  const tenantTemplates = await db.orm.public.WhatsappTemplate.where({
    tenantId,
  }).all();

  const duplicate = tenantTemplates.find(
    (t) =>
      t.ruleType !== ruleType &&
      t.metaTemplateName?.toLowerCase() === normalizedName
  );

  if (duplicate) {
    throw new AppError(
      `Meta template name "${normalizedName}" is already used by ${duplicate.ruleType}. Please use a unique template name.`,
      409
    );
  }

  const existing = tenantTemplates.find((t) => t.ruleType === ruleType);

  const saved = !existing
    ? await db.orm.public.WhatsappTemplate.create({
        tenantId,
        ruleType,
        metaTemplateName: normalizedName,
        languageCode: input.languageCode || "en",
        bodyText: input.bodyText.trim(),
        isActive: input.isActive ?? true,
      })
    : await db.orm.public.WhatsappTemplate.where({
        id: existing.id,
        tenantId,
      }).update({
        metaTemplateName: normalizedName,
        languageCode: input.languageCode || existing.languageCode,
        bodyText: input.bodyText.trim(),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      });

  const config = await db.orm.public.WhatsappConfig.where({ tenantId }).first();
  if (!config?.wabaId?.trim() || !config?.encryptedAccessToken) {
    return {
      template: saved,
      metaSync: {
        synced: false as const,
        error:
          "Add your WABA ID and Access Token in the Configuration tab to auto-create templates on Meta.",
      },
    };
  }

  let accessToken: string;
  try {
    accessToken = decryptSecret(config.encryptedAccessToken);
  } catch {
    return {
      template: saved,
      metaSync: {
        synced: false as const,
        error: "Failed to decrypt WhatsApp access token for Meta sync.",
      },
    };
  }

  const sampleBodyText = renderTemplate(input.bodyText.trim(), {
    member_name: "Aarav Sharma",
    gym_name: "IronCore Fitness",
    plan_name: "Quarterly Pro",
    amount_paid: "2,500",
    amount_due: "500",
    expiry_date: "31 Dec 2026",
    invoice_no: "INV-1042",
    member_id: "MEM-101",
    status: "ACTIVE",
  });

  const metaResult = await ensureMetaWhatsappTemplate({
    wabaId: config.wabaId.trim(),
    accessToken,
    name: normalizedName,
    language: input.languageCode || "en",
    sampleBodyText,
  });

  if (!metaResult.ok) {
    return {
      template: saved,
      metaSync: {
        synced: false as const,
        error: metaResult.error,
      },
    };
  }

  return {
    template: saved,
    metaSync: {
      synced: true as const,
      action: metaResult.action,
      status: metaResult.status,
    },
  };
}

async function resolveAndSendForTenant(params: {
  tenantId: string;
  ruleType: RuleType;
  memberId?: string | null;
  phone: string;
  vars: Record<string, string | number | undefined | null>;
  skipEnabledCheck?: boolean;
}) {
  const [config, customTemplate] = await Promise.all([
    db.orm.public.WhatsappConfig.where({ tenantId: params.tenantId }).first(),
    db.orm.public.WhatsappTemplate.where({
      tenantId: params.tenantId,
      ruleType: params.ruleType,
    }).first(),
  ]);

  if (!config?.phoneNumberId || !config.encryptedAccessToken) {
    return {
      ok: false,
      error: "WhatsApp Phone Number ID or Access Token is not configured",
    };
  }

  if (!params.skipEnabledCheck && !config.isEnabled) {
    return { ok: false, error: "Automation is turned off" };
  }

  let accessToken: string;
  try {
    accessToken = decryptSecret(config.encryptedAccessToken);
  } catch {
    return { ok: false, error: "Failed to decrypt WhatsApp access token" };
  }

  const template = customTemplate ?? DEFAULT_TEMPLATES[params.ruleType];
  const bodyText = renderTemplate(template.bodyText, params.vars);

  const result = await sendMetaWhatsappMessage({
    phoneNumberId: config.phoneNumberId,
    accessToken,
    toPhone: params.phone,
    bodyText,
    metaTemplateName: template.metaTemplateName,
    languageCode: template.languageCode,
  });

  await db.orm.public.AutomationLog.create({
    tenantId: params.tenantId,
    memberId: params.memberId ?? null,
    ruleType: params.ruleType,
    phone: params.phone,
    messagePreview: bodyText.slice(0, 300),
    status: result.ok ? "SENT" : "FAILED",
    providerMessageId: result.messageId ?? null,
    errorMessage: result.error ?? null,
  });

  return result;
}

export async function sendTestWhatsapp(
  tenantId: string,
  input: SendTestMessageInput
) {
  const tenant = await db.orm.public.Tenant.where({ id: tenantId }).first();
  if (!tenant) {
    throw new AppError("Gym workspace not found", 404);
  }

  const ruleType: RuleType = input.ruleType ?? "FEE_REMINDER";
  const result = await resolveAndSendForTenant({
    tenantId,
    ruleType,
    phone: input.phone,
    skipEnabledCheck: true,
    vars: {
      member_name: "Test Member",
      gym_name: tenant.name,
      plan_name: "Monthly Plan",
      amount_paid: "1,000",
      amount_due: "500",
      expiry_date: formatDate(new Date(Date.now() + 3 * 86400000)),
      invoice_no: "INV-TEST01",
    },
  });

  if (!result.ok) {
    throw new AppError(result.error || "Failed to send test message", 400);
  }

  await db.orm.public.WhatsappConfig.where({ tenantId }).update({
    lastTestedAt: new Date(),
  });

  return { sent: true, messageId: result.messageId };
}

export async function triggerMemberEventAutomation(params: {
  tenantId: string;
  ruleType: "WELCOME" | "PAYMENT_RECEIPT";
  member: {
    id: string;
    fullName: string;
    phone: string;
    planId: string | null;
    qrCode?: string | null;
    status?: string;
    totalFeeInr: number;
    paidAmountInr: number;
    expiryDate: Date | string | null;
  };
  amountPaid?: number;
  invoiceNo?: string;
  planName?: string | null;
  paymentMode?: string;
  paymentNotes?: string | null;
}) {
  try {
    const [tenant, config] = await Promise.all([
      db.orm.public.Tenant.where({ id: params.tenantId }).first(),
      db.orm.public.WhatsappConfig.where({ tenantId: params.tenantId }).first(),
    ]);

    if (!tenant || !tenant.isActive || !config?.isEnabled) return;
    const features = resolveTenantFeatures(tenant.features);
    if (!features.whatsappReminders) return;

    const rules = resolveRules(config.rules);
    if (params.ruleType === "WELCOME" && !rules.welcome) return;
    if (params.ruleType === "PAYMENT_RECEIPT" && !rules.paymentReceipt) return;

    let resolvedPlanName = params.planName ?? "Membership";
    if (!params.planName && params.member.planId) {
      const plan = await db.orm.public.Plan.where({
        id: params.member.planId,
        tenantId: params.tenantId,
      }).first();
      if (plan) resolvedPlanName = plan.name;
    }

    const due = Math.max(
      0,
      params.member.totalFeeInr - params.member.paidAmountInr
    );

    await resolveAndSendForTenant({
      tenantId: params.tenantId,
      ruleType: params.ruleType,
      memberId: params.member.id,
      phone: params.member.phone,
      vars: {
        member_name: params.member.fullName,
        gym_name: tenant.name,
        plan_name: resolvedPlanName,
        amount_paid: (params.amountPaid ?? 0).toLocaleString("en-IN"),
        amount_due: due.toLocaleString("en-IN"),
        expiry_date: formatDate(params.member.expiryDate),
        invoice_no: params.invoiceNo ?? "",
      },
    });

    if (
      params.ruleType === "PAYMENT_RECEIPT" &&
      config.phoneNumberId &&
      config.encryptedAccessToken
    ) {
      try {
        const accessToken = decryptSecret(config.encryptedAccessToken);
        const branding = resolveInvoiceBranding(tenant.features);
        const invoiceNo =
          params.invoiceNo || `INV-${Date.now().toString().slice(-6)}`;
        const pdfBuffer = await generateBrandedInvoicePdfBuffer({
          gymName: tenant.name,
          gymPhone: tenant.phone,
          invoiceNo,
          paidDate: formatDate(new Date()),
          memberName: params.member.fullName,
          memberPhone: params.member.phone,
          planName: resolvedPlanName,
          notes: params.paymentNotes,
          mode: params.paymentMode || "UPI",
          amountInr: params.amountPaid ?? 0,
          totalFeeInr: params.member.totalFeeInr,
          totalPaidInr: params.member.paidAmountInr,
          balanceDue: due,
          branding,
        });

        const pdfResult = await sendMetaWhatsappDocument({
          phoneNumberId: config.phoneNumberId,
          accessToken,
          toPhone: params.member.phone,
          pdfBuffer,
          caption: `${branding.heading} — ${invoiceNo} (${tenant.name})`,
          filename: `${invoiceNo}.pdf`,
        });

        await db.orm.public.AutomationLog.create({
          tenantId: params.tenantId,
          memberId: params.member.id,
          ruleType: "PAYMENT_RECEIPT_PDF",
          phone: params.member.phone,
          messagePreview: `Branded PDF Invoice (${invoiceNo})`,
          status: pdfResult.ok ? "SENT" : "FAILED",
          providerMessageId: pdfResult.messageId ?? null,
          errorMessage: pdfResult.error ?? null,
        });
      } catch (err) {
        console.error("Failed to send branded PDF invoice via WhatsApp:", err);
      }
    }

    if (
      params.ruleType === "PAYMENT_RECEIPT" &&
      features.idCards &&
      rules.memberCard &&
      params.member.qrCode &&
      config.phoneNumberId &&
      config.encryptedAccessToken
    ) {
      try {
        const accessToken = decryptSecret(config.encryptedAccessToken);
        const qrBuffer = await QRCode.toBuffer(params.member.qrCode, {
          width: 420,
          margin: 2,
          color: { dark: "#071012", light: "#ffffff" },
        });
        const cardTemplate =
          (await db.orm.public.WhatsappTemplate.where({
            tenantId: params.tenantId,
            ruleType: "MEMBER_CARD",
          }).first()) ?? DEFAULT_TEMPLATES.MEMBER_CARD;

        const caption = renderTemplate(cardTemplate.bodyText, {
          member_name: params.member.fullName,
          gym_name: tenant.name,
          plan_name: resolvedPlanName,
          member_id: params.member.qrCode,
          status: params.member.status ?? "ACTIVE",
          expiry_date: formatDate(params.member.expiryDate),
        });

        const cardResult = await sendMetaWhatsappImage({
          phoneNumberId: config.phoneNumberId,
          accessToken,
          toPhone: params.member.phone,
          imageBuffer: qrBuffer,
          caption,
          filename: `${params.member.qrCode}.png`,
          metaTemplateName: cardTemplate.metaTemplateName,
          languageCode: cardTemplate.languageCode,
        });

        await db.orm.public.AutomationLog.create({
          tenantId: params.tenantId,
          memberId: params.member.id,
          ruleType: "MEMBER_CARD",
          phone: params.member.phone,
          messagePreview: `Digital Member Card (${params.member.qrCode})`,
          status: cardResult.ok ? "SENT" : "FAILED",
          providerMessageId: cardResult.messageId ?? null,
          errorMessage: cardResult.error ?? null,
        });
      } catch (cardErr) {
        console.error("Failed to send member card on WhatsApp:", cardErr);
      }
    }
  } catch (err) {
    console.error("Automation event error:", err);
  }
}

export async function runDueRemindersForTenant(tenantId: string) {
  const [tenant, config, members, plans, logs] = await Promise.all([
    db.orm.public.Tenant.where({ id: tenantId }).first(),
    db.orm.public.WhatsappConfig.where({ tenantId }).first(),
    db.orm.public.Member.where({ tenantId }).all(),
    db.orm.public.Plan.where({ tenantId }).all(),
    db.orm.public.AutomationLog.where({ tenantId }).all(),
  ]);

  if (!tenant || !tenant.isActive) {
    return { sent: 0, failed: 0, skipped: 0 };
  }

  if (
    !config?.isEnabled ||
    !config.phoneNumberId ||
    !config.encryptedAccessToken
  ) {
    throw new AppError(
      "Enable WhatsApp Automation and configure credentials first",
      400
    );
  }

  const rules = resolveRules(config.rules);
  const planMap = new Map(plans.map((p) => [p.id, p]));
  const now = new Date();
  const expiryCutoff = new Date(
    now.getTime() + rules.expiryDaysBefore * 86400000
  );
  const cooldownCutoff = new Date(
    now.getTime() - rules.feeReminderCooldownDays * 86400000
  );
  const expiryCooldown = new Date(now.getTime() - 24 * 3600 * 1000);

  const wasSentRecently = (memberId: string, ruleType: RuleType, since: Date) =>
    logs.some(
      (l) =>
        l.memberId === memberId &&
        l.ruleType === ruleType &&
        l.status === "SENT" &&
        new Date(l.sentAt) >= since
    );

  let sent = 0;
  let failed = 0;
  let skipped = 0;

  for (const m of members) {
    if (m.status !== "ACTIVE") continue;
    const planName = m.planId
      ? (planMap.get(m.planId)?.name ?? "Membership")
      : "Membership";
    const due = Math.max(0, m.totalFeeInr - m.paidAmountInr);

    if (rules.expiryReminder && m.expiryDate) {
      const exp = new Date(m.expiryDate);
      if (exp >= now && exp <= expiryCutoff) {
        if (wasSentRecently(m.id, "EXPIRY_REMINDER", expiryCooldown)) {
          skipped++;
        } else {
          const res = await resolveAndSendForTenant({
            tenantId,
            ruleType: "EXPIRY_REMINDER",
            memberId: m.id,
            phone: m.phone,
            vars: {
              member_name: m.fullName,
              gym_name: tenant.name,
              plan_name: planName,
              amount_due: due.toLocaleString("en-IN"),
              expiry_date: formatDate(m.expiryDate),
            },
          });
          if (res.ok) sent++;
          else failed++;
        }
      }
    }

    if (rules.feeReminder && due > 0) {
      const isDue = !m.nextDueDate || new Date(m.nextDueDate) <= now;
      if (isDue) {
        if (wasSentRecently(m.id, "FEE_REMINDER", cooldownCutoff)) {
          skipped++;
        } else {
          const res = await resolveAndSendForTenant({
            tenantId,
            ruleType: "FEE_REMINDER",
            memberId: m.id,
            phone: m.phone,
            vars: {
              member_name: m.fullName,
              gym_name: tenant.name,
              plan_name: planName,
              amount_due: due.toLocaleString("en-IN"),
              expiry_date: formatDate(m.expiryDate),
            },
          });
          if (res.ok) sent++;
          else failed++;
        }
      }
    }
  }

  const features = resolveTenantFeatures(tenant.features);
  if (features.leadsCrm && rules.leadFollowup) {
    const leads = await db.orm.public.Lead.where({ tenantId }).all();
    for (const lead of leads) {
      if (
        lead.status === "CONVERTED" ||
        lead.status === "LOST" ||
        !lead.followUpDate
      ) {
        continue;
      }
      if (new Date(lead.followUpDate) > now) continue;

      const sentRecently = logs.some(
        (l) =>
          l.phone === lead.phone &&
          l.ruleType === "LEAD_FOLLOWUP" &&
          l.status === "SENT" &&
          new Date(l.sentAt) >= expiryCooldown
      );
      if (sentRecently) {
        skipped++;
        continue;
      }

      const res = await resolveAndSendForTenant({
        tenantId,
        ruleType: "LEAD_FOLLOWUP",
        phone: lead.phone,
        vars: {
          member_name: lead.fullName,
          gym_name: tenant.name,
          plan_name: lead.interestedPlan || "Gym Membership",
        },
      });
      if (res.ok) sent++;
      else failed++;
    }
  }

  return { sent, failed, skipped };
}

export async function runScheduledRemindersForAllTenants() {
  const [tenants, configs] = await Promise.all([
    db.orm.public.Tenant.all(),
    db.orm.public.WhatsappConfig.all(),
  ]);

  const enabledTenantIds = new Set(
    configs
      .filter((c) => c.isEnabled && c.phoneNumberId && c.encryptedAccessToken)
      .map((c) => c.tenantId)
  );

  for (const t of tenants) {
    if (!t.isActive || t.slug === "gymms-platform") continue;
    if (!enabledTenantIds.has(t.id)) continue;
    const features = resolveTenantFeatures(t.features);
    if (!features.whatsappReminders) continue;

    try {
      await runDueRemindersForTenant(t.id);
    } catch (err) {
      console.error(`Scheduled WA reminders failed for tenant ${t.id}:`, err);
    }
  }
}

export async function listAutomationLogs(
  tenantId: string,
  page = 1,
  limit = 10
) {
  const logs = await db.orm.public.AutomationLog.where({ tenantId }).all();
  const sorted = logs.sort(
    (a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime()
  );
  return paginate(sorted, page, limit);
}
