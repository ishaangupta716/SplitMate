import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Plus, Settings2, Users, Wallet } from 'lucide-react';
import { getGroup, type Group } from '@/api/groups.api';
import { getExpenses, type Expense } from '@/api/expenses.api';
import { getGroupBalance, type GroupBalance } from '@/api/settlements.api';
import { toApiError } from '@/api/errors';
import { Alert } from '@/components/ui/Alert';
import { Avatar } from '@/components/ui/Avatar';
import { LoadingPanel } from '@/components/ui/LoadingPanel';
import { useAuthenticatedUser } from '@/features/auth/useAuth';
import { usePageTitle } from '@/hooks/usePageTitle';
import { GroupNavigation } from '@/components/layout/GroupNavigation';
import { formatDate } from '@/lib/format';
import { formatMoney } from '@/lib/money';

export function GroupOverviewPage() {
  const groupId = Number(useParams().groupId);
  const { user } = useAuthenticatedUser();
  const [group, setGroup] = useState<Group | null>(null);
  const [balance, setBalance] = useState<GroupBalance | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const me = (balance?.members ?? []).find((member) => member.userId === user.id);
  usePageTitle(group?.name ?? 'Group overview');

  async function load() {
    if (!Number.isFinite(groupId)) { setError('Invalid group link.'); setLoading(false); return; }
    setLoading(true); setError(null);
    try {
      const [groupData, balanceData, expenseData] = await Promise.all([getGroup(groupId), getGroupBalance(groupId), getExpenses(groupId)]);
      setGroup(groupData); setBalance(balanceData); setExpenses(expenseData);
    } catch (cause) { setError(toApiError(cause).message); }
    finally { setLoading(false); }
  }

  useEffect(() => { void load(); }, [groupId]);

  if (loading) return <LoadingPanel label="Loading group" />;
  if (error || !group || !balance) return <Alert tone="error" title="Couldn't load this group">{error ?? 'Group information is unavailable.'} <button className="ml-2 font-semibold underline" onClick={() => void load()}>Try again</button></Alert>;

  const owner = group.members.some((member) => member.userId === user.id && member.role === 'OWNER');
  const recent = expenses.slice(0, 5);
  return (
    <>
      <GroupNavigation groupId={groupId} />
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link to="/app" className="mb-3 inline-flex items-center gap-2 text-xs font-medium text-muted hover:text-ink">← All groups</Link>
          <p className="text-xs font-semibold uppercase tracking-[0.15em] text-brand-700">Shared group</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">{group.name}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-2">{group.description || 'Keep shared expenses and payments together.'}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`/app/groups/${groupId}/members`} className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-medium hover:bg-panel"><Users className="h-4 w-4" />Members</Link>
          {owner ? <Link to={`/app/groups/${groupId}/settings`} className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-medium hover:bg-panel"><Settings2 className="h-4 w-4" />Settings</Link> : null}
          <Link to={`/app/groups/${groupId}/expenses/new`} className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700"><Plus className="h-4 w-4" />Add expense</Link>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-2 text-sm font-semibold"><Wallet className="h-4 w-4 text-brand-700" />Your position</div>
          <p className="mt-5 text-3xl font-semibold tracking-tight tabular-nums">{formatMoney(Math.abs(me?.netBalance ?? 0))}</p>
          <p className={`mt-1 text-sm font-medium ${(me?.netBalance ?? 0) > 0 ? 'text-positive' : (me?.netBalance ?? 0) < 0 ? 'text-negative' : 'text-muted'}`}>
            {(me?.netBalance ?? 0) > 0 ? 'You are owed' : (me?.netBalance ?? 0) < 0 ? 'You owe' : 'You are settled up'}
          </p>
          <p className="mt-5 text-xs text-muted">Based on expenses and recorded settlements in this group.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link to={`/app/groups/${groupId}/settle`} className="inline-flex h-10 items-center rounded-lg border border-line bg-white px-4 text-sm font-medium hover:bg-panel">View balances</Link>
            <Link to={`/app/groups/${groupId}/expenses`} className="inline-flex h-10 items-center rounded-lg px-4 text-sm font-medium text-ink-2 hover:bg-panel">All expenses</Link>
          </div>
        </section>
        <section className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between"><h2 className="font-semibold">Members</h2><Link to={`/app/groups/${groupId}/members`} className="text-xs font-semibold text-brand-700 hover:underline">Manage</Link></div>
          <div className="mt-4 space-y-3">
            {group.members.slice(0, 5).map((member) => <div key={member.userId} className="flex items-center gap-3"><Avatar name={member.name} /><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{member.name}{member.userId === user.id ? ' (you)' : ''}</p><p className="truncate text-xs text-muted">{member.role.toLowerCase()}</p></div></div>)}
            {group.memberCount > 5 ? <Link to={`/app/groups/${groupId}/members`} className="block text-xs font-medium text-brand-700">View all {group.memberCount} members</Link> : null}
          </div>
        </section>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between"><h2 className="font-semibold">Suggested payments</h2><Link to={`/app/groups/${groupId}/settle`} className="text-xs font-semibold text-brand-700 hover:underline">Settle up</Link></div>
          {balance.suggestedSettlements.length === 0 ? <p className="mt-5 rounded-xl bg-panel p-4 text-sm text-muted">Everyone is settled up in this group.</p> : <div className="mt-4 divide-y divide-line">{balance.suggestedSettlements.slice(0, 5).map((suggestion, index) => <div key={`${suggestion.fromUserId}-${suggestion.toUserId}-${index}`} className="flex items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="truncate text-sm"><span className="font-medium">{suggestion.fromUserName}</span><span className="text-muted"> pays </span><span className="font-medium">{suggestion.toUserName}</span></p><p className="mt-0.5 text-xs text-muted">Suggested transfer</p></div><p className="shrink-0 text-sm font-semibold tabular-nums">{formatMoney(suggestion.amount)}</p></div>)}</div>}
        </section>
        <section className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between"><h2 className="font-semibold">Recent expenses</h2><Link to={`/app/groups/${groupId}/expenses`} className="text-xs font-semibold text-brand-700 hover:underline">View all</Link></div>
          {recent.length === 0 ? <div className="mt-5 rounded-xl bg-panel p-4"><p className="text-sm font-medium">No expenses yet</p><p className="mt-1 text-xs text-muted">Add the first expense to start tracking this group.</p><Link to={`/app/groups/${groupId}/expenses/new`} className="mt-3 inline-flex text-xs font-semibold text-brand-700">Add an expense →</Link></div> : <div className="mt-3 divide-y divide-line">{recent.map((expense) => <Link key={expense.id} to={`/app/groups/${groupId}/expenses/${expense.id}`} className="flex items-center justify-between gap-3 py-3 hover:bg-panel/60"><div className="min-w-0"><p className="truncate text-sm font-medium">{expense.title}</p><p className="mt-0.5 text-xs text-muted">Paid by {expense.paidByName} · {formatDate(expense.expenseDate)}</p></div><p className="shrink-0 text-sm font-semibold tabular-nums">{formatMoney(expense.amount)}</p></Link>)}</div>}
        </section>
      </div>

      <section className="mt-5 rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
        <h2 className="font-semibold">Group balance</h2>
        <p className="mt-1 text-xs text-muted">Positive balances mean a member should receive money. Negative balances mean they owe money.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{balance.members.map((member) => <div key={member.userId} className="rounded-xl bg-panel p-4"><p className="truncate text-sm font-medium">{member.userName}{member.userId === user.id ? ' (you)' : ''}</p><p className={`mt-2 text-lg font-semibold tabular-nums ${member.netBalance > 0 ? 'text-positive' : member.netBalance < 0 ? 'text-negative' : 'text-muted'}`}>{member.netBalance > 0 ? '+' : member.netBalance < 0 ? '−' : ''}{formatMoney(Math.abs(member.netBalance))}</p><p className="mt-1 text-xs text-muted">Paid {formatMoney(member.totalPaid)} · Share {formatMoney(member.totalShare)}</p></div>)}</div>
      </section>
    </>
  );
}
