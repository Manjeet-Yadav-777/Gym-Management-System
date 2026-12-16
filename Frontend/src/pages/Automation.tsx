import { useState } from "react";
import * as yup from "yup";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Info,
  Play,
  RefreshCw,
  Send,
  Sparkles,
} from "lucide-react";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { FormErrorAlert } from "@/components/shared/FormErrorAlert";
import { PageHeader } from "@/components/shared/PageHeader";
import { UnderlineTabs } from "@/components/shared/UnderlineTabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useCurrentUser } from "@/features/auth/hooks/useAuth";
import {
  useAutomationLogs,
  useAutomationOverview,
  useRunDueReminders,
  useSendTestWhatsapp,
  useUpdateAutomationConfig,
  useUpsertAutomationTemplate,
} from "@/features/automation/hooks/useAutomation";
import type {
  AutomationLogItem,
  AutomationRuleType,
} from "@/features/automation/types";

type AutomationTab = "rules" | "templates" | "config" | "logs" | "guide";

const RULE_LABELS: Record<AutomationRuleType, { title: string; desc: string }> =
  {
    WELCOME: {
      title: "Welcome Message",
      desc: "Sent automatically when a new member joins your gym.",
    },
    PAYMENT_RECEIPT: {
      title: "Payment Receipt",
      desc: "Sent automatically when a member payment is logged.",
    },
    EXPIRY_REMINDER: {
      title: "Expiry Reminder",
      desc: "Sent daily before a member's plan expires.",
    },
    FEE_REMINDER: {
      title: "Pending Fee Reminder",
      desc: "Sent daily when an installment or fee balance is due.",
    },
    LEAD_FOLLOWUP: {
      title: "Lead Follow-up",
      desc: "Sent daily on a lead's scheduled follow-up date.",
    },
    MEMBER_CARD: {
      title: "Digital Member Card",
      desc: "Sent with Payment Receipt (uses Image Header + {{1}} Body in Meta).",
    },
  };

const VARIABLES = [
  "{{member_name}}",
  "{{gym_name}}",
  "{{plan_name}}",
  "{{amount_paid}}",
  "{{amount_due}}",
  "{{expiry_date}}",
  "{{invoice_no}}",
  "{{member_id}}",
  "{{status}}",
];

const META_LANGUAGES = [
  { code: "en", label: "English (en)" },
  { code: "en_US", label: "English US (en_US)" },
  { code: "en_GB", label: "English UK (en_GB)" },
  { code: "hi", label: "Hindi (hi)" },
  { code: "mr", label: "Marathi (mr)" },
  { code: "gu", label: "Gujarati (gu)" },
  { code: "pa", label: "Punjabi (pa)" },
  { code: "bn", label: "Bengali (bn)" },
  { code: "ta", label: "Tamil (ta)" },
  { code: "te", label: "Telugu (te)" },
  { code: "kn", label: "Kannada (kn)" },
  { code: "ml", label: "Malayalam (ml)" },
  { code: "ur", label: "Urdu (ur)" },
];

function renderPreview(text: string, gymName: string) {
  const sample: Record<string, string> = {
    member_name: "Karan Singh",
    gym_name: gymName,
    plan_name: "Pro Monthly",
    amount_paid: "1,000",
    amount_due: "500",
    expiry_date: "15 Jan 2027",
    invoice_no: "INV-8F3A1C",
    member_id: "GYM-8F2A1C",
    status: "ACTIVE",
  };
  return text.replace(/\{\{(\w+)\}\}/g, (_m, key: string) => sample[key] ?? "");
}

const templateValidationSchema = yup.object({
  metaTemplateName: yup
    .string()
    .trim()
    .required("Meta Template Name is required")
    .matches(
      /^[a-z0-9_]+$/,
      "Only lowercase letters, numbers, and underscores allowed (e.g. gym_fee_due)"
    ),
  languageCode: yup.string().required("Language is required"),
  bodyText: yup
    .string()
    .trim()
    .min(5, "Message body must be at least 5 characters")
    .max(1000, "Message body cannot exceed 1000 characters")
    .required("Message body is required"),
});

export default function Automation() {
  const [activeTab, setActiveTab] = useState<AutomationTab>("rules");
  const [logsPage, setLogsPage] = useState(1);
  const [selectedRule, setSelectedRule] =
    useState<AutomationRuleType>("FEE_REMINDER");
  const [testPhone, setTestPhone] = useState("");
  const [testSuccess, setTestSuccess] = useState<string | null>(null);
  const [runSummary, setRunSummary] = useState<string | null>(null);
  const [configSaved, setConfigSaved] = useState(false);
  const [templateSyncInfo, setTemplateSyncInfo] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [templateFieldErrors, setTemplateFieldErrors] = useState<
    Record<string, string>
  >({});

  const { data: me } = useCurrentUser();
  const {
    data: overview,
    isLoading,
    isValidating: isRefreshingOverview,
    mutate: refreshOverview,
  } = useAutomationOverview();
  const { data: logsData, isLoading: logsLoading } = useAutomationLogs(
    logsPage,
    10
  );

  const {
    trigger: updateConfig,
    isMutating: isSavingConfig,
    error: configError,
  } = useUpdateAutomationConfig();
  const {
    trigger: saveTemplate,
    isMutating: isSavingTemplate,
    error: templateError,
  } = useUpsertAutomationTemplate();
  const {
    trigger: sendTest,
    isMutating: isSendingTest,
    error: testError,
  } = useSendTestWhatsapp();
  const {
    trigger: runReminders,
    isMutating: isRunning,
    error: runError,
  } = useRunDueReminders();

  const config = overview?.config;
  const isConfigured = Boolean(config?.phoneNumberId && config?.hasAccessToken);
  const rules = config?.rules;
  const templates = overview?.templates ?? [];
  const activeTemplate = templates.find((t) => t.ruleType === selectedRule);

  const [phoneNumberId, setPhoneNumberId] = useState("");
  const [wabaId, setWabaId] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [configSyncedFor, setConfigSyncedFor] = useState("");

  if (
    config &&
    configSyncedFor !== `${config.phoneNumberId}-${config.wabaId}`
  ) {
    setConfigSyncedFor(`${config.phoneNumberId}-${config.wabaId}`);
    setPhoneNumberId(config.phoneNumberId);
    setWabaId(config.wabaId);
  }

  const [metaTemplateName, setMetaTemplateName] = useState("");
  const [languageCode, setLanguageCode] = useState("en");
  const [bodyText, setBodyText] = useState("");
  const [templateSyncedKey, setTemplateSyncedKey] = useState("");

  if (
    activeTemplate &&
    templateSyncedKey !== `${selectedRule}:${activeTemplate.bodyText}`
  ) {
    setTemplateSyncedKey(`${selectedRule}:${activeTemplate.bodyText}`);
    setMetaTemplateName(activeTemplate.metaTemplateName);
    setLanguageCode(activeTemplate.languageCode);
    setBodyText(activeTemplate.bodyText);
  }

  const gymName = me?.tenant?.name ?? "DumbleBee Gym";
  const showIdCards = me?.tenant?.features?.idCards !== false;
  const showLeadsCrm = me?.tenant?.features?.leadsCrm !== false;
  const availableRuleKeys = (
    Object.keys(RULE_LABELS) as AutomationRuleType[]
  ).filter((k) => {
    if (k === "MEMBER_CARD") return showIdCards;
    if (k === "LEAD_FOLLOWUP") return showLeadsCrm;
    return true;
  });

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setConfigSaved(false);
    await updateConfig({
      phoneNumberId,
      wabaId,
      ...(accessToken.trim() ? { accessToken } : {}),
    });
    setAccessToken("");
    setConfigSaved(true);
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    setTemplateSyncInfo(null);
    setTemplateFieldErrors({});
    try {
      await templateValidationSchema.validate(
        { metaTemplateName, languageCode, bodyText },
        { abortEarly: false }
      );
    } catch (err) {
      if (err instanceof yup.ValidationError) {
        const nextErrors: Record<string, string> = {};
        for (const issue of err.inner) {
          if (issue.path && !nextErrors[issue.path]) {
            nextErrors[issue.path] = issue.message;
          }
        }
        setTemplateFieldErrors(nextErrors);
      }
      return;
    }

    try {
      const res = await saveTemplate({
        ruleType: selectedRule,
        metaTemplateName: metaTemplateName.trim(),
        languageCode,
        bodyText: bodyText.trim(),
      });
      const metaSync = res?.metaSync;
      if (!metaSync) {
        setTemplateSyncInfo({
          ok: true,
          message: "Template saved successfully.",
        });
      } else if (metaSync.synced && !("error" in metaSync)) {
        const msg =
          metaSync.action === "CREATED"
            ? `Template saved & submitted to Meta for approval (Status: ${metaSync.status}). Usually approved in 1–2 minutes.`
            : `Template saved & verified on Meta (Status: ${metaSync.status}).`;
        setTemplateSyncInfo({ ok: true, message: msg });
      } else {
        const errorMsg = "error" in metaSync ? metaSync.error : "Unknown error";
        setTemplateSyncInfo({
          ok: false,
          message: `Template saved locally, but Meta auto-sync failed: ${errorMsg}`,
        });
      }
    } catch {
      return;
    }
  };

  const handleTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setTestSuccess(null);
    await sendTest({ phone: testPhone, ruleType: selectedRule });
    setTestSuccess(`Test message sent to ${testPhone}!`);
  };

  const handleRunNow = async () => {
    setRunSummary(null);
    const res = await runReminders();
    setRunSummary(
      `Processed reminders: ${res.sent} sent, ${res.failed} failed, ${res.skipped} skipped.`
    );
  };

  const logColumns: Column<AutomationLogItem>[] = [
    {
      key: "rule",
      header: "Rule",
      render: (l) => (
        <div>
          <p className="font-medium">
            {(l.ruleType as string) === "MEMBER_CARD"
              ? "Digital Member Card"
              : (RULE_LABELS[l.ruleType]?.title ?? l.ruleType)}
          </p>
          <p className="text-xs text-muted-foreground">{l.phone}</p>
        </div>
      ),
    },
    {
      key: "message",
      header: "Message",
      render: (l) => (
        <p className="max-w-xs truncate text-xs text-muted-foreground">
          {l.messagePreview}
        </p>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (l) => (
        <div className="space-y-0.5">
          <Badge
            variant="outline"
            className={
              l.status === "SENT"
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-500"
                : "border-rose-500/30 bg-rose-500/10 text-rose-500"
            }
          >
            {l.status}
          </Badge>
          {l.errorMessage && (
            <p className="max-w-[200px] truncate text-[11px] text-rose-400">
              {l.errorMessage}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "sentAt",
      header: "Sent At",
      render: (l) => (
        <span className="text-xs text-muted-foreground">
          {new Date(l.sentAt).toLocaleString("en-IN", {
            day: "2-digit",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="WhatsApp Automation"
        description="Configure your Meta WhatsApp Cloud API, customize per-gym templates, and automate member reminders."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className={
                config?.isEnabled
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-500"
                  : "text-muted-foreground"
              }
            >
              {config?.isEnabled ? "Automation Active" : "Automation Paused"}
            </Badge>
            <Button
              size="sm"
              variant="outline"
              disabled={isRunning || !config?.isEnabled}
              onClick={handleRunNow}
            >
              <Play className="size-3.5" />
              {isRunning ? "Running..." : "Run Due Reminders Now"}
            </Button>
          </div>
        }
      />

      <FormErrorAlert error={runError} />
      {runSummary && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-500">
          <CheckCircle2 className="size-4 shrink-0" />
          <span>{runSummary}</span>
        </div>
      )}

      <UnderlineTabs<AutomationTab>
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: "rules", label: "Rules" },
          { id: "templates", label: "Templates" },
          { id: "config", label: "Configuration" },
          { id: "logs", label: "Delivery Logs" },
          { id: "guide", label: "Setup Guide" },
        ]}
      />

      {activeTab === "rules" && (
        <div className="space-y-4">
          {!isLoading && !isConfigured && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-500">
              <div className="flex items-center gap-2">
                <AlertTriangle className="size-4 shrink-0" />
                <span>
                  Meta WhatsApp credentials are not configured yet. Add your
                  Phone Number ID and Access Token to turn ON automation.
                </span>
              </div>
              <Button
                type="button"
                size="xs"
                variant="outline"
                onClick={() => setActiveTab("config")}
              >
                Go to Configuration
              </Button>
            </div>
          )}

          <div className="flex items-center justify-between rounded-lg border bg-card p-4">
            <div>
              <p className="text-sm font-semibold">
                Master WhatsApp Automation
              </p>
              <p className="text-xs text-muted-foreground">
                {isConfigured
                  ? "Pause or resume all automated WhatsApp messages for your gym."
                  : "Configure Meta Cloud API credentials first to unlock this switch."}
              </p>
            </div>
            <Switch
              checked={Boolean(config?.isEnabled)}
              disabled={isSavingConfig || isLoading || !isConfigured}
              ariaLabel="Toggle Master Automation"
              onCheckedChange={(checked) =>
                updateConfig({ isEnabled: checked })
              }
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex items-start justify-between gap-4 rounded-lg border bg-card p-4">
              <div>
                <p className="text-sm font-medium">Welcome Message</p>
                <p className="text-xs text-muted-foreground">
                  {RULE_LABELS.WELCOME.desc}
                </p>
              </div>
              <Switch
                checked={rules?.welcome ?? true}
                disabled={isSavingConfig}
                ariaLabel="Toggle Welcome Message"
                onCheckedChange={(checked) =>
                  updateConfig({ rules: { welcome: checked } })
                }
              />
            </div>

            <div className="flex items-start justify-between gap-4 rounded-lg border bg-card p-4">
              <div>
                <p className="text-sm font-medium">Payment Receipt</p>
                <p className="text-xs text-muted-foreground">
                  {RULE_LABELS.PAYMENT_RECEIPT.desc}
                </p>
              </div>
              <Switch
                checked={rules?.paymentReceipt ?? true}
                disabled={isSavingConfig}
                ariaLabel="Toggle Payment Receipt"
                onCheckedChange={(checked) =>
                  updateConfig({ rules: { paymentReceipt: checked } })
                }
              />
            </div>

            <div className="space-y-3 rounded-lg border bg-card p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium">Expiry Reminder</p>
                  <p className="text-xs text-muted-foreground">
                    {RULE_LABELS.EXPIRY_REMINDER.desc}
                  </p>
                </div>
                <Switch
                  checked={rules?.expiryReminder ?? true}
                  disabled={isSavingConfig}
                  ariaLabel="Toggle Expiry Reminder"
                  onCheckedChange={(checked) =>
                    updateConfig({ rules: { expiryReminder: checked } })
                  }
                />
              </div>
              <div className="flex items-center justify-between border-t border-border/50 pt-3 text-xs">
                <span className="text-muted-foreground">
                  Remind days before expiry
                </span>
                <select
                  value={rules?.expiryDaysBefore ?? 3}
                  disabled={isSavingConfig}
                  onChange={(e) =>
                    updateConfig({
                      rules: { expiryDaysBefore: Number(e.target.value) },
                    })
                  }
                  className="h-7 rounded-md border border-input bg-transparent px-2 text-xs outline-none dark:bg-input/30"
                >
                  {[1, 2, 3, 5, 7].map((d) => (
                    <option key={d} value={d}>
                      {d} {d === 1 ? "day" : "days"} before
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-3 rounded-lg border bg-card p-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium">Pending Fee Reminder</p>
                  <p className="text-xs text-muted-foreground">
                    {RULE_LABELS.FEE_REMINDER.desc}
                  </p>
                </div>
                <Switch
                  checked={rules?.feeReminder ?? true}
                  disabled={isSavingConfig}
                  ariaLabel="Toggle Pending Fee Reminder"
                  onCheckedChange={(checked) =>
                    updateConfig({ rules: { feeReminder: checked } })
                  }
                />
              </div>
              <div className="flex items-center justify-between border-t border-border/50 pt-3 text-xs">
                <span className="text-muted-foreground">
                  Repeat cooldown per member
                </span>
                <select
                  value={rules?.feeReminderCooldownDays ?? 7}
                  disabled={isSavingConfig}
                  onChange={(e) =>
                    updateConfig({
                      rules: {
                        feeReminderCooldownDays: Number(e.target.value),
                      },
                    })
                  }
                  className="h-7 rounded-md border border-input bg-transparent px-2 text-xs outline-none dark:bg-input/30"
                >
                  {[1, 3, 5, 7, 15].map((d) => (
                    <option key={d} value={d}>
                      Every {d} {d === 1 ? "day" : "days"}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {showLeadsCrm && (
              <div className="flex items-start justify-between gap-4 rounded-lg border bg-card p-4">
                <div>
                  <p className="text-sm font-medium">Lead Follow-up</p>
                  <p className="text-xs text-muted-foreground">
                    {RULE_LABELS.LEAD_FOLLOWUP.desc}
                  </p>
                </div>
                <Switch
                  checked={rules?.leadFollowup ?? true}
                  disabled={isSavingConfig}
                  ariaLabel="Toggle Lead Follow-up"
                  onCheckedChange={(checked) =>
                    updateConfig({ rules: { leadFollowup: checked } })
                  }
                />
              </div>
            )}

            {showIdCards && (
              <div
                className={`flex items-start justify-between gap-4 rounded-lg border bg-card p-4 ${
                  !showLeadsCrm ? "md:col-span-2" : ""
                }`}
              >
                <div>
                  <p className="text-sm font-medium">Digital Member Card</p>
                  <p className="text-xs text-muted-foreground">
                    {RULE_LABELS.MEMBER_CARD.desc}
                  </p>
                </div>
                <Switch
                  checked={rules?.memberCard ?? true}
                  disabled={isSavingConfig}
                  ariaLabel="Toggle Digital Member Card"
                  onCheckedChange={(checked) =>
                    updateConfig({ rules: { memberCard: checked } })
                  }
                />
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === "templates" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleSaveTemplate}
            className="space-y-4 rounded-lg border bg-card p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold">
                  Custom Message Template
                </h2>
                <p className="text-xs text-muted-foreground">
                  Customize messages for each automated trigger.
                </p>
              </div>
              {config?.wabaId && activeTemplate?.metaTemplateName && (
                <div className="flex shrink-0 items-center gap-1.5">
                  {activeTemplate.metaStatus === "APPROVED" ? (
                    <Badge className="border-emerald-500/30 bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/10">
                      Meta: Approved
                    </Badge>
                  ) : activeTemplate.metaStatus === "PENDING" ||
                    activeTemplate.metaStatus === "IN_APPEAL" ? (
                    <Badge className="border-amber-500/30 bg-amber-500/10 text-amber-500 hover:bg-amber-500/10">
                      Meta: Pending
                    </Badge>
                  ) : activeTemplate.metaStatus ? (
                    <Badge className="border-rose-500/30 bg-rose-500/10 text-rose-500 hover:bg-rose-500/10">
                      Meta: {activeTemplate.metaStatus}
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-muted-foreground">
                      Not on Meta
                    </Badge>
                  )}
                  <button
                    type="button"
                    onClick={() => refreshOverview()}
                    disabled={isRefreshingOverview}
                    title="Refresh Meta approval status"
                    className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`size-3.5 ${isRefreshingOverview ? "animate-spin" : ""}`}
                    />
                  </button>
                </div>
              )}
            </div>

            <FormErrorAlert error={templateError} />
            {templateSyncInfo && (
              <div
                className={`rounded-md border px-3 py-2 text-xs ${
                  templateSyncInfo.ok
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-500"
                    : "border-amber-500/30 bg-amber-500/10 text-amber-500"
                }`}
              >
                {templateSyncInfo.message}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Automation Rule
              </label>
              <select
                value={selectedRule}
                onChange={(e) => {
                  setTemplateSyncInfo(null);
                  setSelectedRule(e.target.value as AutomationRuleType);
                }}
                className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none dark:bg-input/30"
              >
                {availableRuleKeys.map((k) => (
                  <option key={k} value={k}>
                    {RULE_LABELS[k].title}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">
                  Meta Template Name *
                </label>
                <Input
                  value={metaTemplateName}
                  onChange={(e) => {
                    setMetaTemplateName(e.target.value);
                    setTemplateFieldErrors((prev) => ({
                      ...prev,
                      metaTemplateName: "",
                    }));
                  }}
                  placeholder="e.g. gym_fee_due"
                />
                {templateFieldErrors.metaTemplateName && (
                  <p className="text-[11px] text-rose-500">
                    {templateFieldErrors.metaTemplateName}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">
                  Language
                </label>
                <select
                  value={languageCode}
                  onChange={(e) => setLanguageCode(e.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none dark:bg-input/30"
                >
                  {META_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Message Body
              </label>
              <textarea
                rows={4}
                value={bodyText}
                onChange={(e) => {
                  setBodyText(e.target.value);
                  setTemplateFieldErrors((prev) => ({
                    ...prev,
                    bodyText: "",
                  }));
                }}
                className="w-full rounded-md border border-input bg-transparent p-3 text-sm outline-none focus-visible:border-ring dark:bg-input/30"
                placeholder="Write your custom message..."
              />
              {templateFieldErrors.bodyText && (
                <p className="text-[11px] text-rose-500">
                  {templateFieldErrors.bodyText}
                </p>
              )}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {VARIABLES.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setBodyText((prev) => `${prev} ${v}`.trim())}
                    className="rounded border bg-muted/40 px-2 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end border-t pt-3">
              <Button type="submit" disabled={isSavingTemplate}>
                {isSavingTemplate ? "Saving..." : "Save Template"}
              </Button>
            </div>
          </form>

          <div className="space-y-4 rounded-lg border bg-card p-5">
            <div className="flex items-center gap-2">
              <Sparkles className="size-4 text-emerald-500" />
              <h2 className="text-sm font-semibold">Live WhatsApp Preview</h2>
            </div>

            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
              <div className="ml-auto max-w-sm rounded-lg rounded-tr-none bg-[#005c4b] p-3.5 text-sm leading-relaxed text-white shadow-sm">
                <p className="whitespace-pre-wrap">
                  {renderPreview(bodyText, gymName)}
                </p>
                <p className="mt-1.5 text-right text-[10px] text-emerald-200/80">
                  09:00 AM ✓✓
                </p>
              </div>
            </div>

            <p className="text-xs text-muted-foreground">
              Click any variable chip on the left to insert it into your
              template. If a Meta Template Name is provided, DumbleBee sends it
              as an approved Meta Cloud API template with your message as the
              body parameter.
            </p>
          </div>
        </div>
      )}

      {activeTab === "config" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form
            onSubmit={handleSaveConfig}
            className="space-y-4 rounded-lg border bg-card p-5"
          >
            <div>
              <h2 className="text-sm font-semibold">
                Meta WhatsApp Cloud API Credentials
              </h2>
              <p className="text-xs text-muted-foreground">
                Tokens are encrypted with AES-256 before saving.
              </p>
            </div>

            <FormErrorAlert error={configError} />
            {configSaved && (
              <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-500">
                WhatsApp configuration saved.
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Phone Number ID
              </label>
              <Input
                value={phoneNumberId}
                onChange={(e) => setPhoneNumberId(e.target.value)}
                placeholder="e.g. 109283746512345"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                WABA ID (WhatsApp Business Account ID — required for
                auto-creating templates)
              </label>
              <Input
                value={wabaId}
                onChange={(e) => setWabaId(e.target.value)}
                placeholder="WhatsApp Business Account ID"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Permanent Access Token{" "}
                {config?.hasAccessToken && (
                  <span className="font-mono text-[11px] text-emerald-500">
                    (Saved: {config.maskedAccessToken})
                  </span>
                )}
              </label>
              <Input
                type="password"
                value={accessToken}
                onChange={(e) => setAccessToken(e.target.value)}
                placeholder={
                  config?.hasAccessToken
                    ? "Leave blank to keep existing token"
                    : "Paste EAAG... Meta access token"
                }
              />
            </div>

            <div className="flex justify-end border-t pt-3">
              <Button type="submit" disabled={isSavingConfig}>
                {isSavingConfig ? "Saving..." : "Save Credentials"}
              </Button>
            </div>
          </form>

          <form
            onSubmit={handleTest}
            className="space-y-4 rounded-lg border bg-card p-5"
          >
            <div>
              <h2 className="text-sm font-semibold">Test Connection</h2>
              <p className="text-xs text-muted-foreground">
                Send a sample message to verify your credentials before turning
                automation ON.
              </p>
            </div>

            <FormErrorAlert error={testError} />
            {testSuccess && (
              <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-500">
                {testSuccess}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Recipient WhatsApp Number
              </label>
              <Input
                value={testPhone}
                onChange={(e) => setTestPhone(e.target.value)}
                placeholder="9876543210"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Template to Test
              </label>
              <select
                value={selectedRule}
                onChange={(e) =>
                  setSelectedRule(e.target.value as AutomationRuleType)
                }
                className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm outline-none dark:bg-input/30"
              >
                {availableRuleKeys.map((k) => (
                  <option key={k} value={k}>
                    {RULE_LABELS[k].title}
                  </option>
                ))}
              </select>
            </div>

            {config?.lastTestedAt && (
              <p className="text-xs text-muted-foreground">
                Last successful test:{" "}
                {new Date(config.lastTestedAt).toLocaleString("en-IN")}
              </p>
            )}

            <div className="flex justify-end border-t pt-3">
              <Button
                type="submit"
                variant="outline"
                disabled={isSendingTest || !testPhone.trim()}
              >
                <Send className="size-3.5" />
                {isSendingTest ? "Sending..." : "Send Test Message"}
              </Button>
            </div>
          </form>
        </div>
      )}

      {activeTab === "logs" && (
        <DataTable
          columns={logColumns}
          data={logsData?.items ?? []}
          getRowKey={(l) => l.id}
          isLoading={logsLoading}
          emptyMessage="No automated WhatsApp messages sent yet."
          pagination={
            logsData?.meta
              ? {
                  page: logsData.meta.page,
                  totalPages: logsData.meta.totalPages,
                  total: logsData.meta.total,
                  pageSize: logsData.meta.limit,
                  onPageChange: setLogsPage,
                }
              : undefined
          }
        />
      )}

      {activeTab === "guide" && (
        <div className="space-y-5">
          <div className="rounded-lg border bg-card p-6 space-y-5">
            <div>
              <h2 className="text-sm font-semibold">
                How to Connect Your Gym WhatsApp
              </h2>
              <p className="text-xs text-muted-foreground">
                Complete these 3 steps once (~5 mins).
              </p>
            </div>

            <div className="divide-y divide-border/50 text-xs leading-relaxed">
              <div className="flex gap-3.5 pb-4">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted font-semibold">
                  1
                </span>
                <div className="space-y-1">
                  <p className="font-medium text-foreground">
                    Create Meta App &amp; Link Number
                  </p>
                  <p className="text-muted-foreground">
                    Go to{" "}
                    <a
                      href="https://developers.facebook.com"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-0.5 text-emerald-500 underline"
                    >
                      developers.facebook.com{" "}
                      <ExternalLink className="size-3" />
                    </a>{" "}
                    → Create Business App → Add <strong>WhatsApp</strong> → open{" "}
                    <strong>API Setup</strong>, link your gym number, and copy{" "}
                    <strong>Phone Number ID</strong> &amp;{" "}
                    <strong>WABA ID</strong>.
                  </p>
                </div>
              </div>

              <div className="flex gap-3.5 py-4">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted font-semibold">
                  2
                </span>
                <div className="space-y-1">
                  <p className="font-medium text-foreground">
                    Generate Permanent Token
                  </p>
                  <p className="text-muted-foreground">
                    Go to{" "}
                    <a
                      href="https://business.facebook.com/settings"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-0.5 text-emerald-500 underline"
                    >
                      business.facebook.com/settings{" "}
                      <ExternalLink className="size-3" />
                    </a>{" "}
                    → <strong>System Users → Add (Admin)</strong> → Assign App
                    (Full Control) → <strong>Generate Token</strong> (Expiry:
                    Never, with{" "}
                    <code className="rounded bg-muted px-1">
                      whatsapp_business_messaging
                    </code>
                    ).
                  </p>
                </div>
              </div>

              <div className="flex gap-3.5 pt-4">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted font-semibold">
                  3
                </span>
                <div className="space-y-1">
                  <p className="font-medium text-foreground">
                    Save, Test &amp; Turn ON
                  </p>
                  <p className="text-muted-foreground">
                    Paste your IDs &amp; token in <strong>Configuration</strong>
                    , click <strong>Send Test Message</strong>, and turn ON{" "}
                    <strong>Master WhatsApp Automation</strong> in{" "}
                    <strong>Rules</strong>.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-end border-t pt-4">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setActiveTab("config")}
              >
                Open Configuration →
              </Button>
            </div>
          </div>

          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-6 space-y-2.5 text-xs leading-relaxed">
            <div className="flex items-center gap-1.5 text-sm font-semibold text-amber-500">
              <Info className="size-4 shrink-0" />
              <span>Billing &amp; Terms</span>
            </div>
            <div className="space-y-2 text-muted-foreground">
              <p>
                <strong>Direct Meta Billing:</strong> DumbleBee charges ₹0
                per-message markup. Meta bills automated Utility messages
                (~₹0.11–₹0.14/msg) directly to your Meta Business Billing.
              </p>
              <p>
                <strong>Dedicated Number:</strong> The linked number cannot be
                active on the regular WhatsApp mobile app at the same time.
              </p>
              <p>
                <strong>Meta Policy:</strong> Template approvals, message
                delivery, and limits are governed by Meta. DumbleBee is not
                responsible for failures caused by Meta policy issues or expired
                tokens.
              </p>
              <p>
                <strong>Pause Anytime:</strong> You can pause or stop all
                automated messages anytime from the <strong>Rules</strong> tab.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
