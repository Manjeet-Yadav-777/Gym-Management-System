export type AutomationRuleType =
  | "WELCOME"
  | "PAYMENT_RECEIPT"
  | "EXPIRY_REMINDER"
  | "FEE_REMINDER"
  | "LEAD_FOLLOWUP"
  | "MEMBER_CARD";

export interface AutomationRulesConfig {
  welcome: boolean;
  paymentReceipt: boolean;
  memberCard: boolean;
  expiryReminder: boolean;
  expiryDaysBefore: number;
  feeReminder: boolean;
  feeReminderCooldownDays: number;
  leadFollowup: boolean;
}

export interface WhatsappTemplateItem {
  ruleType: AutomationRuleType;
  metaTemplateName: string;
  languageCode: string;
  bodyText: string;
  isActive: boolean;
  isCustom: boolean;
  metaStatus?: string | null;
}

export interface AutomationLogItem {
  id: string;
  tenantId: string;
  memberId: string | null;
  ruleType: AutomationRuleType;
  phone: string;
  messagePreview: string;
  status: "SENT" | "FAILED";
  providerMessageId: string | null;
  errorMessage: string | null;
  sentAt: string;
}

export interface AutomationOverviewResponse {
  config: {
    isEnabled: boolean;
    phoneNumberId: string;
    wabaId: string;
    hasAccessToken: boolean;
    maskedAccessToken: string;
    rules: AutomationRulesConfig;
    lastTestedAt: string | null;
  };
  templates: WhatsappTemplateItem[];
  recentLogs: AutomationLogItem[];
}

export type MetaTemplateSyncResult =
  | { synced: true; action: "EXISTS" | "CREATED"; status: string }
  | { synced: false; error: string };

export interface UpsertTemplateResponse {
  template: WhatsappTemplateItem;
  metaSync: MetaTemplateSyncResult;
}
