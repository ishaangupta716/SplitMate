import { api } from './client';

export type SplitType = 'EQUAL' | 'EXACT' | 'PERCENTAGE';
export type ApiSplitType = SplitType | 'CUSTOM';

export interface ExpenseSplit {
  userId: number;
  userName: string;
  amount: number;
}

export interface Expense {
  id: number;
  groupId: number;
  title: string;
  description: string | null;
  amount: number;
  expenseDate: string;
  splitType: ApiSplitType;
  paidByUserId: number;
  paidByName: string;
  createdByUserId: number;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
  splits: ExpenseSplit[];
}

export interface ExpenseSplitInput {
  userId: number;
  amount: number;
}

export interface ExpenseInput {
  title: string;
  description: string;
  amount: number;
  expenseDate: string;
  splitType: ApiSplitType;
  paidByUserId: number;
  splits: ExpenseSplitInput[];
}

export async function getExpenses(groupId: number): Promise<Expense[]> {
  const { data } = await api.get<Expense[]>(`/groups/${groupId}/expenses`);
  return data;
}

export async function getExpense(groupId: number, expenseId: number): Promise<Expense> {
  const { data } = await api.get<Expense>(`/groups/${groupId}/expenses/${expenseId}`);
  return data;
}

export async function createExpense(groupId: number, input: ExpenseInput): Promise<Expense> {
  const { data } = await api.post<Expense>(`/groups/${groupId}/expenses`, input);
  return data;
}

export async function updateExpense(groupId: number, expenseId: number, input: ExpenseInput): Promise<Expense> {
  const { data } = await api.put<Expense>(`/groups/${groupId}/expenses/${expenseId}`, input);
  return data;
}

export async function deleteExpense(groupId: number, expenseId: number): Promise<void> {
  await api.delete(`/groups/${groupId}/expenses/${expenseId}`);
}
