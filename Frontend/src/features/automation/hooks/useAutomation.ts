import useSWR, { useSWRConfig } from "swr";
import useSWRMutation from "swr/mutation";
import type { PaginatedResponse } from "@/lib/apiClient";
import {
  runDueRemindersApi,
  sendTestWhatsappApi,
  updateAutomationConfigApi,
  upsertAutomationTemplateApi,
} from "../api/automationApi";
import type {
  AutomationLogItem,
  AutomationOverviewResponse,
  AutomationRuleType,
  AutomationRulesConfig,
} from "../types";

export const AUTOMATION_KEY = "/automation";
export const AUTOMATION_LOGS_KEY = "/automation/logs";

export function useAutomationOverview() {
  return useSWR<AutomationOverviewResponse>(AUTOMATION_KEY);
}

export function useAutomationLogs(page = 1, limit = 10) {
  return useSWR<PaginatedResponse<AutomationLogItem>>(
    `${AUTOMATION_LOGS_KEY}?page=${page}&limit=${limit}`
  );
}

export function useUpdateAutomationConfig() {
  const { mutate } = useSWRConfig();
  return useSWRMutation(
    AUTOMATION_KEY,
    async (
      _key,
      {
        arg,
      }: {
        arg: {
          isEnabled?: boolean;
          phoneNumberId?: string;
          wabaId?: string;
          accessToken?: string;
          rules?: Partial<AutomationRulesConfig>;
        };
      }
    ) => updateAutomationConfigApi(arg),
    {
      onSuccess: () => mutate(AUTOMATION_KEY),
    }
  );
}

export function useUpsertAutomationTemplate() {
  const { mutate } = useSWRConfig();
  return useSWRMutation(
    `${AUTOMATION_KEY}/templates`,
    async (
      _key,
      {
        arg,
      }: {
        arg: {
          ruleType: AutomationRuleType;
          metaTemplateName?: string;
          languageCode: string;
          bodyText: string;
          isActive?: boolean;
        };
      }
    ) => upsertAutomationTemplateApi(arg.ruleType, arg),
    {
      onSuccess: () => mutate(AUTOMATION_KEY),
    }
  );
}

export function useSendTestWhatsapp() {
  const { mutate } = useSWRConfig();
  return useSWRMutation(
    `${AUTOMATION_KEY}/test`,
    async (
      _key,
      { arg }: { arg: { phone: string; ruleType?: AutomationRuleType } }
    ) => sendTestWhatsappApi(arg),
    {
      onSuccess: () => {
        mutate(AUTOMATION_KEY);
        mutate(
          (key) =>
            typeof key === "string" && key.startsWith(AUTOMATION_LOGS_KEY)
        );
      },
    }
  );
}

export function useRunDueReminders() {
  const { mutate } = useSWRConfig();
  return useSWRMutation(
    `${AUTOMATION_KEY}/run-reminders`,
    async () => runDueRemindersApi(),
    {
      onSuccess: () => {
        mutate(AUTOMATION_KEY);
        mutate(
          (key) =>
            typeof key === "string" && key.startsWith(AUTOMATION_LOGS_KEY)
        );
      },
    }
  );
}
