import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calculator, Save } from 'lucide-react';
import { getGroup, type Group } from '@/api/groups.api';
import { createExpense, getExpense, updateExpense, type ExpenseInput, type SplitType } from '@/api/expenses.api';
import { toApiError } from '@/api/errors';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { LoadingPanel } from '@/components/ui/LoadingPanel';
import { PageTitle } from '@/components/ui/PageTitle';
import { useAuthenticatedUser } from '@/features/auth/useAuth';
import { usePageTitle } from '@/hooks/usePageTitle';
import { formatMoney } from '@/lib/money';
import { GroupNavigation } from '@/components/layout/GroupNavigation';
import { equalSplit, initialExactAmounts, initialPercentages, percentageAmounts, validateSplit } from '@/lib/splits';

const today = () => {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
};
const legacySplitMode = import.meta.env.VITE_SPLIT_TYPE_MODE === 'legacy';

export function ExpenseFormPage() {
  const params = useParams();
  const groupId = Number(params.groupId);
  const expenseId = params.expenseId ? Number(params.expenseId) : null;
  const editing = expenseId !== null;
  const navigate = useNavigate();
  const { user } = useAuthenticatedUser();
  const [group, setGroup] = useState<Group | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(today());
  const [paidByUserId, setPaidByUserId] = useState<number>(user.id);
  const [splitType, setSplitType] = useState<SplitType>('EQUAL');
  const [exactValues, setExactValues] = useState<Record<number, string>>({});
  const [percentages, setPercentages] = useState<Record<number, string>>({});
  const [includedMemberIds, setIncludedMemberIds] = useState<number[]>([]);
  const [exactTouched, setExactTouched] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  usePageTitle(editing ? 'Edit expense' : 'Add expense');

  const memberIds = useMemo(() => group?.members.map((member) => member.userId) ?? [], [group]);
  const parsedAmount = Number(amount || 0);
  const numericAmount = Number.isFinite(parsedAmount) ? parsedAmount : 0;
  const splitMemberIds = useMemo(
    () => splitType === 'EQUAL' ? memberIds : memberIds.filter((id) => includedMemberIds.includes(id)),
    [splitType, memberIds, includedMemberIds],
  );
  const preview = useMemo(() => {
    if (splitType === 'EQUAL') return equalSplit(numericAmount, splitMemberIds);
    if (splitType === 'PERCENTAGE') return percentageAmounts(numericAmount, percentages, splitMemberIds);
    return splitMemberIds.map((userId) => ({ userId, value: Number(exactValues[userId] ?? 0), amount: Number(exactValues[userId] ?? 0) }));
  }, [splitType, numericAmount, splitMemberIds, percentages, exactValues]);
  const splitError = validateSplit(splitType, numericAmount, splitType === 'PERCENTAGE' ? percentages : exactValues, splitMemberIds);

  async function load() {
    setLoading(true); setError(null);
    try {
      const groupData = await getGroup(groupId);
      setGroup(groupData);
      setPaidByUserId(groupData.members.some((member) => member.userId === user.id) ? user.id : (groupData.members[0]?.userId ?? user.id));
      const allMemberIds = groupData.members.map((member) => member.userId);
      setIncludedMemberIds(allMemberIds);
      setExactValues(initialExactAmounts(0, allMemberIds));
      setPercentages(initialPercentages(allMemberIds));
      if (editing && expenseId !== null) {
        const expense = await getExpense(groupId, expenseId);
        setTitle(expense.title);
        setDescription(expense.description ?? '');
        setAmount(Number(expense.amount).toFixed(2));
        setExpenseDate(expense.expenseDate);
        setPaidByUserId(expense.paidByUserId);
        const type = expense.splitType === 'PERCENTAGE' ? 'PERCENTAGE' : expense.splitType === 'EQUAL' ? 'EQUAL' : 'EXACT';
        setSplitType(type);
        setIncludedMemberIds(expense.splits.map((split) => split.userId));
        if (type === 'PERCENTAGE') {
          const restoredPercentages: Record<number, string> = {};
          let usedPercentage = 0;
          expense.splits.forEach((split, index) => {
            const isLast = index === expense.splits.length - 1;
            const percentage = isLast
              ? Math.max(0, 100 - usedPercentage)
              : Math.round((Number(split.amount) / Number(expense.amount)) * 10_000) / 100;
            restoredPercentages[split.userId] = percentage.toFixed(2);
            usedPercentage += percentage;
          });
          setPercentages(restoredPercentages);
        } else {
          setExactValues(Object.fromEntries(expense.splits.map((split) => [split.userId, Number(split.amount).toFixed(2)])));
          setExactTouched(true);
        }
      }
    } catch (cause) { setError(toApiError(cause).message); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, [groupId, expenseId]);

  function changeSplitType(value: SplitType) {
    const selectedIds = splitMemberIds.length > 0 ? splitMemberIds : memberIds;
    setSplitType(value);
    if (value === 'EXACT') { setExactValues(initialExactAmounts(numericAmount, selectedIds)); setExactTouched(false); }
    if (value === 'PERCENTAGE') setPercentages(initialPercentages(selectedIds));
    if (value !== 'EQUAL' && includedMemberIds.length === 0) setIncludedMemberIds(memberIds);
  }

  function toggleParticipant(userId: number, included: boolean) {
    const nextIds = memberIds.filter((id) => included ? (includedMemberIds.includes(id) || id === userId) : (includedMemberIds.includes(id) && id !== userId));
    setIncludedMemberIds(nextIds);
    if (splitType === 'EXACT') { setExactValues(initialExactAmounts(numericAmount, nextIds)); setExactTouched(false); }
    if (splitType === 'PERCENTAGE') setPercentages(initialPercentages(nextIds));
  }

  function changeTotal(value: string) {
    setAmount(value);
    if (!exactTouched) setExactValues(initialExactAmounts(Number(value || 0), splitMemberIds));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(null);
    if (!title.trim()) { setError('Enter an expense title.'); return; }
    if (!Number.isFinite(numericAmount) || numericAmount < 0.01 || !/^\d{1,10}(\.\d{1,2})?$/.test(amount)) { setError('Enter an amount with up to 2 decimal places.'); return; }
    if (!expenseDate || expenseDate > today()) { setError('Expense date cannot be in the future.'); return; }
    if (memberIds.length === 0) { setError('Add at least one member to this group first.'); return; }
    if (splitType !== 'EQUAL' && splitMemberIds.length === 0) { setError('Choose at least one person to include in this split.'); return; }
    if (splitError) { setError(splitError); return; }
    if (preview.some((item) => item.amount < 0.01)) { setError('Each member’s share must be at least ₹0.01. Adjust the split or use equal splitting.'); return; }

    let apiSplitType: ExpenseInput['splitType'] = splitType;
    let splitValues: Array<{ userId: number; amount: number }> = [];
    if (splitType === 'EXACT') splitValues = splitMemberIds.map((userId) => ({ userId, amount: Number(exactValues[userId]) }));
    if (splitType === 'PERCENTAGE') splitValues = splitMemberIds.map((userId) => ({ userId, amount: Number(percentages[userId]) }));
    if (legacySplitMode && splitType !== 'EQUAL') {
      apiSplitType = 'CUSTOM';
      splitValues = preview.map((item) => ({ userId: item.userId, amount: item.amount }));
    }
    const payload: ExpenseInput = {
      title: title.trim(), description: description.trim(), amount: numericAmount,
      expenseDate, splitType: apiSplitType, paidByUserId, splits: splitType === 'EQUAL' ? [] : splitValues,
    };
    setSubmitting(true);
    try {
      const saved = editing && expenseId !== null
        ? await updateExpense(groupId, expenseId, payload)
        : await createExpense(groupId, payload);
      navigate(`/app/groups/${groupId}/expenses/${saved.id}`, { replace: true });
    } catch (cause) { setError(toApiError(cause).message); }
    finally { setSubmitting(false); }
  }

  if (loading) return <LoadingPanel label={editing ? 'Loading expense' : 'Preparing expense form'} />;
  if (!group) return <Alert tone="error" title="Couldn't load this group">{error ?? 'Group information is unavailable.'}</Alert>;

  return (
    <div className="mx-auto max-w-3xl">
      <Link to={`/app/groups/${groupId}/expenses`} className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink"><ArrowLeft className="h-4 w-4" />Back to expenses</Link>
      <GroupNavigation groupId={groupId} />
      <PageTitle eyebrow={group.name} title={editing ? 'Edit expense' : 'Add an expense'} description="Record who paid and how the cost is shared." />
      <form onSubmit={submit} className="space-y-5">
        {error ? <Alert tone="error">{error}</Alert> : null}
        <section className="space-y-4 rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
          <h2 className="font-semibold">Expense details</h2>
          <div><label htmlFor="expense-title" className="mb-1.5 block text-sm font-medium">What was this for?</label><input id="expense-title" autoFocus maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Groceries, Hotel, Dinner" className="h-11 w-full rounded-lg border border-line-strong px-3.5 text-base outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100" /></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label htmlFor="expense-amount" className="mb-1.5 block text-sm font-medium">Amount (₹)</label><input id="expense-amount" type="number" min="0.01" max="9999999999.99" step="0.01" inputMode="decimal" value={amount} onChange={(event) => changeTotal(event.target.value)} placeholder="0.00" className="h-11 w-full rounded-lg border border-line-strong px-3.5 text-base tabular-nums outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100" /></div>
            <div><label htmlFor="expense-date" className="mb-1.5 block text-sm font-medium">Date</label><input id="expense-date" type="date" max={today()} value={expenseDate} onChange={(event) => setExpenseDate(event.target.value)} className="h-11 w-full rounded-lg border border-line-strong px-3.5 text-base outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100" /></div>
          </div>
          <div><label htmlFor="paid-by" className="mb-1.5 block text-sm font-medium">Paid by</label><select id="paid-by" value={paidByUserId} onChange={(event) => setPaidByUserId(Number(event.target.value))} className="h-11 w-full rounded-lg border border-line-strong bg-white px-3.5 text-base outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100">{group.members.map((member) => <option key={member.userId} value={member.userId}>{member.name}{member.userId === user.id ? ' (you)' : ''}</option>)}</select></div>
          <div><label htmlFor="expense-description" className="mb-1.5 block text-sm font-medium">Note <span className="font-normal text-muted">(optional)</span></label><textarea id="expense-description" rows={3} maxLength={1000} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Add a little context" className="w-full rounded-lg border border-line-strong px-3.5 py-3 text-base outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100" /></div>
        </section>

        <section className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center gap-2"><Calculator className="h-4 w-4 text-brand-700" /><h2 className="font-semibold">How should this be split?</h2></div>
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            {(['EQUAL', 'EXACT', 'PERCENTAGE'] as SplitType[]).map((type) => <button key={type} type="button" onClick={() => changeSplitType(type)} className={`rounded-xl border px-3 py-3 text-left transition ${splitType === type ? 'border-brand-600 bg-brand-50 ring-1 ring-brand-600' : 'border-line hover:border-line-strong'}`}><span className="block text-sm font-semibold">{type === 'EQUAL' ? 'Equally' : type === 'EXACT' ? 'Exact amounts' : 'By percentage'}</span><span className="mt-1 block text-xs text-muted">{type === 'EQUAL' ? 'Split evenly between all members' : type === 'EXACT' ? 'Enter each person’s share' : 'Set each person’s percentage'}</span></button>)}
          </div>
          {splitType !== 'EQUAL' ? <div className="mt-5 space-y-3">{group.members.map((member) => {
            const included = splitMemberIds.includes(member.userId);
            const share = preview.find((item) => item.userId === member.userId)?.amount;
            return <div key={member.userId} className="flex flex-col gap-3 rounded-xl bg-panel p-3 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{member.name}{member.userId === user.id ? ' (you)' : ''}</p>
                <p className="text-xs text-muted">{member.email}</p>
              </div>
              <label className="flex items-center gap-2 text-xs font-medium text-ink-2"><input type="checkbox" checked={included} onChange={(event) => toggleParticipant(member.userId, event.target.checked)} className="h-4 w-4 rounded border-line-strong accent-brand-600" />Include</label>
              {included ? <div className="w-full sm:w-40">
                <label className="sr-only" htmlFor={`split-${member.userId}`}>{splitType === 'EXACT' ? `Amount for ${member.name}` : `Percentage for ${member.name}`}</label>
                <div className="relative"><input id={`split-${member.userId}`} type="number" min="0.01" max={splitType === 'PERCENTAGE' ? '100' : undefined} step="0.01" inputMode="decimal" value={splitType === 'EXACT' ? (exactValues[member.userId] ?? '') : (percentages[member.userId] ?? '')} onChange={(event) => splitType === 'EXACT' ? (setExactTouched(true), setExactValues((previous) => ({ ...previous, [member.userId]: event.target.value }))) : setPercentages((previous) => ({ ...previous, [member.userId]: event.target.value }))} className="h-10 w-full rounded-lg border border-line-strong bg-white px-3 pr-10 text-right text-sm tabular-nums outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100" /><span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted">{splitType === 'EXACT' ? '₹' : '%'}</span></div>
              </div> : <p className="w-full text-right text-xs text-muted sm:w-40">Not included</p>}
              <p className="min-w-28 text-right text-sm font-semibold tabular-nums">{included ? formatMoney(share ?? 0) : '—'}</p>
            </div>;
          })}</div> : <div className="mt-5 space-y-2">{preview.map((item) => { const member = group.members.find((person) => person.userId === item.userId); return <div key={item.userId} className="flex items-center justify-between rounded-lg bg-panel px-4 py-3 text-sm"><span>{member?.name ?? 'Member'}</span><span className="font-semibold tabular-nums">{formatMoney(item.amount)}</span></div>; })}</div>}
          {splitType !== 'EQUAL' ? <p className="mt-3 text-xs text-muted">Choose who shares this expense, then enter the selected members’ amounts or percentages.</p> : null}
          {splitError ? <p className="mt-3 text-sm text-negative">{splitError}</p> : null}
          {splitType === 'PERCENTAGE' && !splitError ? <p className="mt-3 text-xs leading-5 text-muted">Amounts are rounded down to paise; any remaining paise are assigned to the last member in this list.</p> : null}
          {legacySplitMode && splitType !== 'EQUAL' ? <p className="mt-3 text-xs text-warning">Compatibility mode: this split is sent as calculated custom amounts for the older EQUAL/CUSTOM backend.</p> : null}
        </section>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end"><Link to={`/app/groups/${groupId}/expenses`} className="inline-flex h-11 items-center justify-center rounded-lg border border-line bg-white px-5 text-sm font-medium hover:bg-panel">Cancel</Link><Button type="submit" loading={submitting} icon={<Save className="h-4 w-4" />} fullWidth>{editing ? 'Save changes' : 'Save expense'}</Button></div>
      </form>
    </div>
  );
}
