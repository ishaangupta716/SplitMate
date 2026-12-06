import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import { getExpense, deleteExpense, type Expense } from '@/api/expenses.api';
import { getGroup, type Group } from '@/api/groups.api';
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

export function ExpenseDetailPage() {
  const { groupId: groupParam, expenseId: expenseParam } = useParams();
  const groupId = Number(groupParam); const expenseId = Number(expenseParam);
  const navigate = useNavigate();
  const { user } = useAuthenticatedUser();
  const [group, setGroup] = useState<Group | null>(null);
  const [expense, setExpense] = useState<Expense | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  usePageTitle(expense?.title ?? 'Expense details');

  async function load() {
    setLoading(true); setError(null);
    try { const [groupData, expenseData] = await Promise.all([getGroup(groupId), getExpense(groupId, expenseId)]); setGroup(groupData); setExpense(expenseData); }
    catch (cause) { setError(toApiError(cause).message); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, [groupId, expenseId]);

  async function remove() {
    if (!window.confirm(`Delete “${expense?.title}”? This will recalculate group balances.`)) return;
    setDeleting(true); setError(null);
    try { await deleteExpense(groupId, expenseId); navigate(`/app/groups/${groupId}/expenses`, { replace: true }); }
    catch (cause) { setError(toApiError(cause).message); }
    finally { setDeleting(false); }
  }

  if (loading) return <LoadingPanel label="Loading expense" />;
  if (!expense || !group) return <Alert tone="error" title="Couldn't load this expense">{error ?? 'Expense information is unavailable.'} <button className="ml-2 underline" onClick={() => void load()}>Try again</button></Alert>;
  const owner = group.members.some((member) => member.userId === user.id && member.role === 'OWNER');
  const canEdit = owner || expense.createdByUserId === user.id;
  return (
    <>
      <Link to={`/app/groups/${groupId}/expenses`} className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink"><ArrowLeft className="h-4 w-4" />Back to expenses</Link>
      <GroupNavigation groupId={groupId} />
      <PageTitle eyebrow={group.name} title={expense.title} description={`${formatDate(expense.expenseDate)} · Paid by ${expense.paidByName}`} action={canEdit ? <div className="flex gap-2"><Link to={`/app/groups/${groupId}/expenses/${expenseId}/edit`} className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-medium hover:bg-panel"><Pencil className="h-4 w-4" />Edit</Link><Button variant="secondary" icon={<Trash2 className="h-4 w-4" />} disabled={deleting} loading={deleting} onClick={() => void remove()}>Delete</Button></div> : undefined} />
      {error ? <Alert tone="error" className="mb-4">{error}</Alert> : null}
      <div className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
        <section className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6"><p className="text-sm text-muted">Total expense</p><p className="mt-2 text-3xl font-semibold tabular-nums">{formatMoney(expense.amount)}</p><div className="mt-6 space-y-4 border-t border-line pt-5 text-sm"><div className="flex justify-between gap-3"><span className="text-muted">Paid by</span><span className="font-medium">{expense.paidByName}</span></div><div className="flex justify-between gap-3"><span className="text-muted">Split method</span><span className="font-medium">{expense.splitType}</span></div><div className="flex justify-between gap-3"><span className="text-muted">Added by</span><span className="font-medium">{expense.createdByName}</span></div></div>{expense.description ? <div className="mt-5 border-t border-line pt-5"><p className="text-xs font-semibold uppercase tracking-wide text-muted">Note</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6">{expense.description}</p></div> : null}</section>
        <section className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6"><h2 className="font-semibold">Split breakdown</h2><p className="mt-1 text-xs text-muted">Each member’s share of this expense.</p><div className="mt-4 divide-y divide-line">{expense.splits.map((split) => <div key={split.userId} className="flex items-center justify-between gap-4 py-3"><span className="text-sm font-medium">{split.userName}{split.userId === user.id ? ' (you)' : ''}</span><span className="text-sm font-semibold tabular-nums">{formatMoney(split.amount)}</span></div>)}</div><div className="mt-3 flex justify-between border-t border-line pt-4 text-sm font-semibold"><span>Total split</span><span className="tabular-nums">{formatMoney(expense.splits.reduce((sum, split) => sum + Number(split.amount), 0))}</span></div></section>
      </div>
      {!canEdit ? <p className="mt-4 text-xs text-muted">Only the person who created this expense or the group owner can edit or delete it.</p> : null}
    </>
  );
}
