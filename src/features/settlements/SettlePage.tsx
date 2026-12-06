import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRightLeft, CheckCircle2 } from 'lucide-react';
import { getGroup } from '@/api/groups.api';
import { createSettlement, getGroupBalance, getSettlements, type GroupBalance, type Settlement, type SettlementSuggestion } from '@/api/settlements.api';
import { toApiError } from '@/api/errors';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { LoadingPanel } from '@/components/ui/LoadingPanel';
import { PageTitle } from '@/components/ui/PageTitle';
import { useAuthenticatedUser } from '@/features/auth/useAuth';
import { usePageTitle } from '@/hooks/usePageTitle';
import { formatDate } from '@/lib/format';
import { formatMoney } from '@/lib/money';
import { GroupNavigation } from '@/components/layout/GroupNavigation';

const today = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

export function SettlePage() {
  const groupId = Number(useParams().groupId);
  const { user } = useAuthenticatedUser();
  const [groupName, setGroupName] = useState('Group');
  const [balance, setBalance] = useState<GroupBalance | null>(null);
  const [history, setHistory] = useState<Settlement[]>([]);
  const [selected, setSelected] = useState<SettlementSuggestion | null>(null);
  const [amount, setAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(today());
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  usePageTitle('Settle up');

  async function load() {
    setLoading(true); setError(null);
    try {
      const [group, balanceData, records] = await Promise.all([getGroup(groupId), getGroupBalance(groupId), getSettlements(groupId)]);
      setGroupName(group.name); setBalance(balanceData); setHistory(records);
    } catch (cause) { setError(toApiError(cause).message); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, [groupId]);

  function startSettlement(suggestion: SettlementSuggestion) {
    setSelected(suggestion); setAmount(Number(suggestion.amount).toFixed(2)); setPaymentDate(today()); setNote(''); setNotice(null); setError(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(null); setNotice(null);
    const value = Number(amount);
    if (!selected || !Number.isFinite(value) || value < 0.01 || value > selected.amount) { setError('Enter a valid payment amount that does not exceed the currently suggested amount.'); return; }
    if (!paymentDate || paymentDate > today()) { setError('Payment date cannot be in the future.'); return; }
    setSubmitting(true);
    try {
      await createSettlement(groupId, { paidToUserId: selected.toUserId, amount: value, paymentDate, note: note.trim() });
      setSelected(null); setNotice('Payment recorded. Group balances have been recalculated.'); await load();
    } catch (cause) { setError(toApiError(cause).message); }
    finally { setSubmitting(false); }
  }

  if (loading) return <LoadingPanel label="Loading balances and payments" />;
  if (!balance) return <Alert tone="error" title="Couldn't load balances">{error ?? 'Balance information is unavailable.'} <button className="ml-2 underline" onClick={() => void load()}>Try again</button></Alert>;
  const mySuggestions = balance.suggestedSettlements.filter((item) => item.fromUserId === user.id);
  const otherSuggestions = balance.suggestedSettlements.filter((item) => item.fromUserId !== user.id);
  return (
    <>
      <Link to={`/app/groups/${groupId}`} className="mb-4 inline-flex text-sm font-medium text-muted hover:text-ink">← {groupName}</Link>
      <GroupNavigation groupId={groupId} />
      <PageTitle eyebrow="Group ledger" title="Settle up" description="Review who owes whom and record payments you make." />
      {error ? <Alert tone="error" className="mb-4">{error}</Alert> : null}
      {notice ? <Alert tone="success" className="mb-4">{notice}</Alert> : null}
      <section className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
        <h2 className="font-semibold">Suggested payments</h2>
        <p className="mt-1 text-sm text-muted">These transfers would settle the group’s current balances. You can record only payments you make to someone you currently owe.</p>
        {balance.suggestedSettlements.length === 0 ? <div className="mt-5 rounded-xl bg-positive-soft p-5 text-center"><CheckCircle2 className="mx-auto h-7 w-7 text-positive" /><p className="mt-2 font-semibold text-positive">Everyone is settled up</p><p className="mt-1 text-sm text-muted">There are no pending suggested payments in this group.</p></div> : <div className="mt-4 divide-y divide-line">{mySuggestions.map((suggestion, index) => <div key={`${suggestion.toUserId}-${index}`} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center"><div className="min-w-0 flex-1"><p className="text-sm font-semibold">You pay {suggestion.toUserName}</p><p className="mt-0.5 text-xs text-muted">Current suggested amount</p></div><p className="text-lg font-semibold tabular-nums">{formatMoney(suggestion.amount)}</p><Button size="sm" onClick={() => startSettlement(suggestion)}>Record payment</Button></div>)}{otherSuggestions.map((suggestion, index) => <div key={`other-${suggestion.fromUserId}-${suggestion.toUserId}-${index}`} className="flex items-center justify-between gap-3 py-4"><div className="min-w-0"><p className="text-sm"><span className="font-semibold">{suggestion.fromUserName}</span><span className="text-muted"> pays </span><span className="font-semibold">{suggestion.toUserName}</span></p><p className="mt-0.5 text-xs text-muted">Not a payment you can record</p></div><p className="shrink-0 text-sm font-semibold tabular-nums">{formatMoney(suggestion.amount)}</p></div>)}</div>}
      </section>

      {selected ? <form onSubmit={submit} className="mt-5 space-y-4 rounded-2xl border border-brand-200 bg-brand-50/50 p-5 sm:p-6"><div className="flex items-center gap-2"><ArrowRightLeft className="h-4 w-4 text-brand-700" /><h2 className="font-semibold">Record payment to {selected.toUserName}</h2></div><p className="text-sm text-ink-2">You are recording that you paid this member. The maximum suggested amount right now is {formatMoney(selected.amount)}.</p><div className="grid gap-4 sm:grid-cols-2"><div><label htmlFor="settle-amount" className="mb-1.5 block text-sm font-medium">Amount (₹)</label><input id="settle-amount" type="number" min="0.01" max={selected.amount} step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} className="h-11 w-full rounded-lg border border-line-strong bg-white px-3.5 text-base tabular-nums outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100" /></div><div><label htmlFor="settle-date" className="mb-1.5 block text-sm font-medium">Payment date</label><input id="settle-date" type="date" max={today()} value={paymentDate} onChange={(event) => setPaymentDate(event.target.value)} className="h-11 w-full rounded-lg border border-line-strong bg-white px-3.5 text-base outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100" /></div></div><div><label htmlFor="settle-note" className="mb-1.5 block text-sm font-medium">Note <span className="font-normal text-muted">(optional)</span></label><textarea id="settle-note" rows={2} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} placeholder="e.g. Paid by UPI" className="w-full rounded-lg border border-line-strong bg-white px-3.5 py-3 text-base outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100" /></div><div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Button type="button" variant="secondary" onClick={() => setSelected(null)}>Cancel</Button><Button type="submit" loading={submitting}>Confirm payment</Button></div><p className="text-xs leading-5 text-muted">Recorded settlements are permanent in this backend. There is no edit or delete action.</p></form> : null}

      <section className="mt-5 rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6"><h2 className="font-semibold">Member balances</h2><p className="mt-1 text-xs text-muted">Net position after expenses and settlements.</p><div className="mt-4 divide-y divide-line">{balance.members.map((member) => <div key={member.userId} className="flex items-center justify-between gap-3 py-3"><div><p className="text-sm font-medium">{member.userName}{member.userId === user.id ? ' (you)' : ''}</p><p className="mt-0.5 text-xs text-muted">Paid {formatMoney(member.totalPaid)} · Share {formatMoney(member.totalShare)}</p></div><div className="text-right"><p className={`text-sm font-semibold tabular-nums ${member.netBalance > 0 ? 'text-positive' : member.netBalance < 0 ? 'text-negative' : 'text-muted'}`}>{member.netBalance > 0 ? '+' : member.netBalance < 0 ? '−' : ''}{formatMoney(Math.abs(member.netBalance))}</p><p className="mt-0.5 text-xs text-muted">{member.netBalance > 0 ? 'To receive' : member.netBalance < 0 ? 'To pay' : 'Settled'}</p></div></div>)}</div></section>

      <section className="mt-5 overflow-hidden rounded-2xl border border-line bg-white shadow-sm"><div className="border-b border-line px-5 py-4"><h2 className="font-semibold">Payment history</h2><p className="mt-1 text-xs text-muted">Recorded settlements in this group.</p></div>{history.length === 0 ? <p className="px-5 py-8 text-sm text-muted">No payments have been recorded yet.</p> : <div className="divide-y divide-line">{history.map((record) => <div key={record.id} className="flex items-center justify-between gap-3 px-5 py-4"><div className="min-w-0"><p className="truncate text-sm"><span className="font-semibold">{record.paidByName}</span><span className="text-muted"> paid </span><span className="font-semibold">{record.paidToName}</span></p><p className="mt-0.5 truncate text-xs text-muted">{formatDate(record.paymentDate)}{record.note ? ` · ${record.note}` : ''}</p></div><p className="shrink-0 text-sm font-semibold tabular-nums">{formatMoney(record.amount)}</p></div>)}</div>}</section>
    </>
  );
}
