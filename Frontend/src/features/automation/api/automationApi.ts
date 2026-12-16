import { apiClient } from "@/lib/apiClient";
import type {
  AutomationOverviewResponse,
  AutomationRuleType,
  AutomationRulesConfig,
  UpsertTemplateResponse,
} from "../types";

export async function updateAutomationConfigApi(payload: {
  isEnabled?: boolean;
  phoneNumberId?: string;
  wabaId?: string;
  accessToken?: string;
  rules?: Partial<AutomationRulesConfig>;
}): Promise<AutomationOverviewResponse> {
  const { data } = await apiClient.put<{ data: AutomationOverviewResponse }>(
    "/automation/config",
    payload
  );
  return data.data;
}

export async function upsertAutomationTemplateApi(
  ruleType: AutomationRuleType,
  payload: {
    metaTemplateName?: string;
    languageCode: string;
    bodyText: string;
    isActive?: boolean;
  }
): Promise<UpsertTemplateResponse> {
  const { data } = await apiClient.put<{ data: UpsertTemplateResponse }>(
    `/automation/templates/${ruleType}`,
    payload
  );
  return data.data;
}

export async function sendTestWhatsappApi(payload: {
  phone: string;
  ruleType?: AutomationRuleType;
}) {
  const { data } = await apiClient.post("/automation/test", payload);
  return data.data;
}

export async function runDueRemindersApi(): Promise<{
  sent: number;
  failed: number;
  skipped: number;
}> {
  const { data } = await apiClient.post<{
    data: { sent: number; failed: number; skipped: number };
  }>("/automation/run-reminders");
  return data.data;
}
