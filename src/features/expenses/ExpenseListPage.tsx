import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Plus, Search, ReceiptText } from 'lucide-react';
import { getGroup } from '@/api/groups.api';
import { getExpenses, type Expense } from '@/api/expenses.api';
import { toApiError } from '@/api/errors';
import { Alert } from '@/components/ui/Alert';
import { LoadingPanel } from '@/components/ui/LoadingPanel';
import { PageTitle } from '@/components/ui/PageTitle';
import { usePageTitle } from '@/hooks/usePageTitle';
import { GroupNavigation } from '@/components/layout/GroupNavigation';
import { formatDate } from '@/lib/format';
import { formatMoney } from '@/lib/money';

export function ExpenseListPage() {
  const groupId = Number(useParams().groupId);
  const [groupName, setGroupName] = useState('Group');
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  usePageTitle('Expenses');

  async function load() {
    setLoading(true); setError(null);
    try { const [group, rows] = await Promise.all([getGroup(groupId), getExpenses(groupId)]); setGroupName(group.name); setExpenses(rows); }
    catch (cause) { setError(toApiError(cause).message); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, [groupId]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return expenses;
    return expenses.filter((expense) => `${expense.title} ${expense.description ?? ''} ${expense.paidByName}`.toLowerCase().includes(needle));
  }, [expenses, query]);

  return (
    <>
      <Link to={`/app/groups/${groupId}`} className="mb-4 inline-flex text-sm font-medium text-muted hover:text-ink">← {groupName}</Link>
      <GroupNavigation groupId={groupId} />
      <PageTitle eyebrow="Group ledger" title="Expenses" description="All expenses recorded in this group, newest first." action={<Link to={`/app/groups/${groupId}/expenses/new`} className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700"><Plus className="h-4 w-4" />Add expense</Link>} />
      <div className="mb-4 flex items-center gap-3 rounded-xl border border-line bg-white px-3.5"><Search className="h-4 w-4 shrink-0 text-muted" /><input aria-label="Search expenses" placeholder="Search description or payer" value={query} onChange={(event) => setQuery(event.target.value)} className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted" />{query ? <button onClick={() => setQuery('')} className="text-xs font-semibold text-brand-700">Clear</button> : null}</div>
      {error ? <Alert tone="error" title="Couldn't load expenses">{error} <button className="ml-2 underline" onClick={() => void load()}>Try again</button></Alert> : null}
      {loading ? <LoadingPanel label="Loading expenses" /> : filtered.length === 0 ? <div className="rounded-2xl border border-dashed border-line-strong bg-white px-6 py-14 text-center"><ReceiptText className="mx-auto h-8 w-8 text-muted" /><h2 className="mt-3 font-semibold">{expenses.length === 0 ? 'No expenses yet' : 'No matching expenses'}</h2><p className="mt-1 text-sm text-muted">{expenses.length === 0 ? 'Add the first expense to this group.' : 'Try another search term.'}</p>{expenses.length === 0 ? <Link to={`/app/groups/${groupId}/expenses/new`} className="mt-4 inline-flex h-10 items-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white">Add expense</Link> : null}</div> : (
        <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm"><div className="flex items-center justify-between border-b border-line px-5 py-3"><p className="text-sm font-semibold">Ledger entries</p><p className="text-xs text-muted">{filtered.length} of {expenses.length}</p></div><div className="divide-y divide-line">{filtered.map((expense) => <Link key={expense.id} to={`/app/groups/${groupId}/expenses/${expense.id}`} className="flex items-center gap-3 px-4 py-4 transition hover:bg-panel/70 sm:px-5"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><ReceiptText className="h-5 w-5" /></span><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{expense.title}</p><p className="mt-1 truncate text-xs text-muted">Paid by {expense.paidByName} · {formatDate(expense.expenseDate)} · {expense.splitType}</p></div><p className="shrink-0 text-sm font-semibold tabular-nums">{formatMoney(expense.amount)}</p></Link>)}</div></section>
      )}
      <p className="mt-3 text-xs text-muted">Search filters the expenses already loaded for this group. The backend does not provide server-side search or pagination.</p>
    </>
  );
}
