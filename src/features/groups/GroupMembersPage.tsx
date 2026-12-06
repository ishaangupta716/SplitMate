import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MailPlus, UserMinus } from 'lucide-react';
import { addGroupMember, getGroup, removeGroupMember, type Group } from '@/api/groups.api';
import { getGroupBalance, type GroupBalance } from '@/api/settlements.api';
import { toApiError } from '@/api/errors';
import { Alert } from '@/components/ui/Alert';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { LoadingPanel } from '@/components/ui/LoadingPanel';
import { PageTitle } from '@/components/ui/PageTitle';
import { TextField } from '@/components/ui/TextField';
import { useAuthenticatedUser } from '@/features/auth/useAuth';
import { usePageTitle } from '@/hooks/usePageTitle';
import { GroupNavigation } from '@/components/layout/GroupNavigation';
import { formatMoney } from '@/lib/money';

export function GroupMembersPage() {
  const groupId = Number(useParams().groupId);
  const { user } = useAuthenticatedUser();
  const [group, setGroup] = useState<Group | null>(null);
  const [balance, setBalance] = useState<GroupBalance | null>(null);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const owner = group?.members.some((member) => member.userId === user.id && member.role === 'OWNER') ?? false;
  usePageTitle('Members');

  async function load() {
    setLoading(true); setError(null);
    try {
      const [groupData, balanceData] = await Promise.all([getGroup(groupId), getGroupBalance(groupId)]);
      setGroup(groupData); setBalance(balanceData);
    } catch (cause) { setError(toApiError(cause).message); }
    finally { setLoading(false); }
  }

  useEffect(() => { void load(); }, [groupId]);

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(null); setNotice(null);
    if (!email.trim()) { setError('Enter the email address of an existing SplitMate user.'); return; }
    setSubmitting(true);
    try { await addGroupMember(groupId, email.trim().toLowerCase()); setEmail(''); setNotice('Member added to the group.'); await load(); }
    catch (cause) { setError(toApiError(cause).message); }
    finally { setSubmitting(false); }
  }

  async function remove(userId: number, name: string) {
    const memberBalance = balance?.members.find((item) => item.userId === userId)?.netBalance ?? 0;
    if (Math.abs(memberBalance) >= 0.01) { setError(`${name} has an outstanding balance of ${formatMoney(Math.abs(memberBalance))}. Settle the balance before removing this member.`); return; }
    if (!window.confirm(`Remove ${name} from this group? Their past expense records may remain in the group history.`)) return;
    setError(null); setNotice(null);
    try { await removeGroupMember(groupId, userId); setNotice(`${name} was removed from the group.`); await load(); }
    catch (cause) { setError(toApiError(cause).message); }
  }

  if (loading) return <LoadingPanel label="Loading members" />;
  if (!group || !balance) return <Alert tone="error" title="Couldn't load members">{error ?? 'Group information is unavailable.'} <button className="ml-2 underline" onClick={() => void load()}>Try again</button></Alert>;

  return (
    <>
      <Link to={`/app/groups/${groupId}`} className="mb-4 inline-flex text-sm font-medium text-muted hover:text-ink">← {group.name}</Link>
      <GroupNavigation groupId={groupId} />
      <PageTitle eyebrow="Group management" title="Members" description={`${group.memberCount} people in this group.`} />
      {error ? <Alert tone="error" className="mb-4">{error}</Alert> : null}
      {notice ? <Alert tone="success" className="mb-4">{notice}</Alert> : null}
      {owner ? <form onSubmit={add} className="mb-6 rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6"><h2 className="font-semibold">Add a member</h2><p className="mt-1 text-sm text-muted">Enter the exact email address they used to register for SplitMate.</p><div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end"><div className="flex-1"><TextField label="Member email" type="email" placeholder="person@example.com" value={email} onChange={(event) => setEmail(event.target.value)} /></div><Button type="submit" loading={submitting} icon={<MailPlus className="h-4 w-4" />}>Add member</Button></div></form> : null}
      <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm"><div className="border-b border-line px-5 py-4"><h2 className="font-semibold">People in this group</h2></div><div className="divide-y divide-line">{group.members.map((member) => {
        const net = balance.members.find((item) => item.userId === member.userId)?.netBalance ?? 0;
        const blocked = Math.abs(net) >= 0.01;
        return <div key={member.userId} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center"><Avatar name={member.name} className="h-10 w-10" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{member.name}{member.userId === user.id ? ' (you)' : ''}</p><p className="truncate text-xs text-muted">{member.email}</p></div><div className="sm:text-right"><p className="text-xs font-medium text-ink-2">{member.role === 'OWNER' ? 'Group owner' : 'Member'}</p><p className={`mt-1 text-xs ${net > 0 ? 'text-positive' : net < 0 ? 'text-negative' : 'text-muted'}`}>{net > 0 ? 'Should receive ' : net < 0 ? 'Owes ' : 'Settled · '}{formatMoney(Math.abs(net))}</p></div>{owner && member.userId !== user.id ? <Button size="sm" variant="secondary" disabled={blocked} title={blocked ? 'Settle this member’s balance first' : 'Remove member'} icon={<UserMinus className="h-4 w-4" />} onClick={() => void remove(member.userId, member.name)}>Remove</Button> : null}</div>;
      })}</div></section>
      {owner ? <p className="mt-3 text-xs leading-5 text-muted">Members with non-zero outstanding balances cannot be removed from this screen. Ask them to settle their balance first.</p> : null}
    </>
  );
}
