import type { SplitType } from '@/api/expenses.api';

export interface SplitPreview {
  userId: number;
  value: number;
  amount: number;
}

export function equalSplit(total: number, userIds: number[]): SplitPreview[] {
  if (userIds.length === 0) return [];
  const cents = Math.max(0, Math.round(total * 100));
  const sorted = [...userIds].sort((a, b) => a - b);
  const base = Math.floor(cents / sorted.length);
  const remainder = cents % sorted.length;
  return sorted.map((userId, index) => ({
    userId,
    value: fromCents(base + (index < remainder ? 1 : 0)),
    amount: fromCents(base + (index < remainder ? 1 : 0)),
  }));
}

export function percentageAmounts(total: number, percentages: Record<number, string>, userIds: number[]): SplitPreview[] {
  if (userIds.length === 0) return [];
  const cents = Math.max(0, Math.round(total * 100));
  let allocated = 0;
  return userIds.map((userId, index) => {
    const percentage = Number(percentages[userId] ?? 0);
    const amountCents = index === userIds.length - 1
      ? cents - allocated
      : Math.floor((cents * percentage) / 100 + 1e-8);
    allocated += amountCents;
    return { userId, value: percentage, amount: fromCents(amountCents) };
  });
}

export function validateSplit(
  type: SplitType,
  total: number,
  values: Record<number, string>,
  userIds: number[],
): string | null {
  if (type === 'EQUAL') return null;
  if (userIds.length === 0) return 'This group needs at least one member.';
  const numbers = userIds.map((id) => Number(values[id] ?? 0));
  if (numbers.some((value) => !Number.isFinite(value) || value <= 0)) {
    return type === 'PERCENTAGE'
      ? 'Enter a percentage greater than zero for every member.'
      : 'Enter a split amount greater than zero for every member.';
  }
  if (type === 'PERCENTAGE') {
    const sum = numbers.reduce((acc, value) => acc + value, 0);
    return Math.abs(sum - 100) < 0.0001 ? null : `Percentages must add up to 100% (currently ${sum.toFixed(2)}%).`;
  }
  const sumCents = numbers.reduce((acc, value) => acc + Math.round(value * 100), 0);
  return sumCents === Math.round(total * 100)
    ? null
    : `Split amounts must add up to ${total.toFixed(2)}.`;
}

export function initialPercentages(userIds: number[]): Record<number, string> {
  if (userIds.length === 0) return {};
  const totalHundredths = 10_000;
  const each = Math.floor(totalHundredths / userIds.length);
  let remaining = totalHundredths;
  const result: Record<number, string> = {};
  userIds.forEach((id, index) => {
    const value = index === userIds.length - 1 ? remaining : each;
    result[id] = (value / 100).toFixed(2);
    remaining -= value;
  });
  return result;
}

export function initialExactAmounts(total: number, userIds: number[]): Record<number, string> {
  const split = equalSplit(total, userIds);
  return Object.fromEntries(split.map((item) => [item.userId, item.amount.toFixed(2)]));
}

function fromCents(cents: number): number {
  return Number((cents / 100).toFixed(2));
}
