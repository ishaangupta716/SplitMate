import { api } from './client';

export interface MemberBalance {
  userId: number;
  userName: string;
  totalPaid: number;
  totalShare: number;
  netBalance: number;
}

export interface SettlementSuggestion {
  fromUserId: number;
  fromUserName: string;
  toUserId: number;
  toUserName: string;
  amount: number;
}

export interface GroupBalance {
  groupId: number;
  groupName: string;
  members: MemberBalance[];
  suggestedSettlements: SettlementSuggestion[];
}

export interface Settlement {
  id: number;
  paidByUserId: number;
  paidByName: string;
  paidToUserId: number;
  paidToName: string;
  amount: number;
  paymentDate: string;
  note: string | null;
  createdAt: string;
}

export interface SettlementInput {
  paidToUserId: number;
  amount: number;
  paymentDate: string;
  note: string;
}

export async function getGroupBalance(groupId: number): Promise<GroupBalance> {
  const { data } = await api.get<GroupBalance>(`/groups/${groupId}/balances`);
  return data;
}

export async function getSettlementSuggestions(groupId: number): Promise<SettlementSuggestion[]> {
  const { data } = await api.get<SettlementSuggestion[]>(`/groups/${groupId}/settlements/suggestions`);
  return data;
}

export async function getSettlements(groupId: number): Promise<Settlement[]> {
  const { data } = await api.get<Settlement[]>(`/groups/${groupId}/settlements`);
  return data;
}

export async function createSettlement(groupId: number, input: SettlementInput): Promise<Settlement> {
  const { data } = await api.post<Settlement>(`/groups/${groupId}/settlements`, input);
  return data;
}
