import { apiClient } from "@/lib/apiClient";
import type { CreateExpenseInput, Expense } from "../types";

export async function createExpenseApi(
  payload: CreateExpenseInput
): Promise<Expense> {
  const { data } = await apiClient.post<{ data: Expense }>(
    "/expenses",
    payload
  );
  return data.data;
}

export async function deleteExpenseApi(id: string): Promise<void> {
  await apiClient.delete(`/expenses/${id}`);
}
