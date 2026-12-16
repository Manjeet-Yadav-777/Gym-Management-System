import type { Request, Response } from "express";
import { sendSuccess } from "../../utils/apiResponse.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { parsePagination } from "../../utils/pagination.js";
import type { RuleType } from "./automation.schema.js";
import {
  getAutomationState,
  listAutomationLogs,
  runDueRemindersForTenant,
  sendTestWhatsapp,
  updateWhatsappConfig,
  upsertWhatsappTemplate,
} from "./automation.service.js";

export const getAutomationOverview = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await getAutomationState(req.tenantId!);
    return sendSuccess(res, data);
  }
);

export const putConfig = asyncHandler(async (req: Request, res: Response) => {
  const data = await updateWhatsappConfig(req.tenantId!, req.body);
  return sendSuccess(res, data, "WhatsApp automation settings saved");
});

export const putTemplate = asyncHandler(async (req: Request, res: Response) => {
  const ruleType = String(req.params.ruleType) as RuleType;
  const data = await upsertWhatsappTemplate(req.tenantId!, ruleType, req.body);
  return sendSuccess(res, data, "Template saved");
});

export const postTestMessage = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await sendTestWhatsapp(req.tenantId!, req.body);
    return sendSuccess(res, data, "Test WhatsApp message sent");
  }
);

export const postRunReminders = asyncHandler(
  async (req: Request, res: Response) => {
    const data = await runDueRemindersForTenant(req.tenantId!);
    return sendSuccess(
      res,
      data,
      `Reminders processed: ${data.sent} sent, ${data.failed} failed, ${data.skipped} skipped`
    );
  }
);

export const getLogs = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit } = parsePagination(req.query);
  const data = await listAutomationLogs(req.tenantId!, page, limit);
  return sendSuccess(res, data);
});
