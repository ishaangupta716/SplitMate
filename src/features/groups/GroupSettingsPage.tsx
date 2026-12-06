import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, Save, Trash2 } from 'lucide-react';
import { updateGroup, deleteGroup, getGroup, type Group } from '@/api/groups.api';
import { getGroupBalance, type GroupBalance } from '@/api/settlements.api';
import { toApiError } from '@/api/errors';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { LoadingPanel } from '@/components/ui/LoadingPanel';
import { PageTitle } from '@/components/ui/PageTitle';
import { TextField } from '@/components/ui/TextField';
import { useAuthenticatedUser } from '@/features/auth/useAuth';
import { usePageTitle } from '@/hooks/usePageTitle';
import { GroupNavigation } from '@/components/layout/GroupNavigation';
import { formatMoney } from '@/lib/money';

export function GroupSettingsPage() {
  const groupId = Number(useParams().groupId);
  const navigate = useNavigate();
  const { user } = useAuthenticatedUser();
  const [group, setGroup] = useState<Group | null>(null);
  const [balance, setBalance] = useState<GroupBalance | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const owner = group?.members.some((member) => member.userId === user.id && member.role === 'OWNER') ?? false;
  const outstanding = balance?.members.filter((member) => Math.abs(member.netBalance) >= 0.01) ?? [];
  usePageTitle('Group settings');

  async function load() {
    setLoading(true); setError(null);
    try {
      const [groupData, balanceData] = await Promise.all([getGroup(groupId), getGroupBalance(groupId)]);
      setGroup(groupData); setBalance(balanceData); setName(groupData.name); setDescription(groupData.description ?? '');
    } catch (cause) { setError(toApiError(cause).message); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, [groupId]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(null); setNotice(null);
    if (!name.trim()) { setError('Group name is required.'); return; }
    setSaving(true);
    try { const updated = await updateGroup(groupId, { name: name.trim(), description: description.trim() }); setGroup(updated); setNotice('Group details saved.'); }
    catch (cause) { setError(toApiError(cause).message); }
    finally { setSaving(false); }
  }

  async function remove() {
    if (outstanding.length > 0) return;
    const confirmed = window.confirm(`Delete “${group?.name}”? This action cannot be undone.`);
    if (!confirmed) return;
    setDeleting(true); setError(null);
    try { await deleteGroup(groupId); navigate('/app', { replace: true }); }
    catch (cause) { setError(toApiError(cause).message); }
    finally { setDeleting(false); }
  }

  if (loading) return <LoadingPanel label="Loading group settings" />;
  if (!group || !balance) return <Alert tone="error" title="Couldn't load settings">{error ?? 'Group information is unavailable.'} <button className="ml-2 underline" onClick={() => void load()}>Try again</button></Alert>;
  if (!owner) return <Alert tone="warning" title="Owner access required">Only the group owner can change group settings.</Alert>;

  return (
    <>
      <Link to={`/app/groups/${groupId}`} className="mb-4 inline-flex text-sm font-medium text-muted hover:text-ink">← {group.name}</Link>
      <GroupNavigation groupId={groupId} />
      <PageTitle eyebrow="Group management" title="Settings" description="Update the group details or review its deletion status." />
      {error ? <Alert tone="error" className="mb-4">{error}</Alert> : null}
      {notice ? <Alert tone="success" className="mb-4">{notice}</Alert> : null}
      <form onSubmit={save} className="space-y-5 rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
        <h2 className="font-semibold">Group details</h2>
        <TextField label="Group name" value={name} maxLength={100} onChange={(event) => setName(event.target.value)} />
        <div><label htmlFor="group-desc" className="mb-1.5 block text-sm font-medium">Description</label><textarea id="group-desc" rows={4} maxLength={500} value={description} onChange={(event) => setDescription(event.target.value)} className="block w-full rounded-lg border border-line-strong px-3.5 py-3 text-base outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100" /><p className="mt-1 text-right text-xs text-muted">{description.length}/500</p></div>
        <div className="flex justify-end"><Button type="submit" loading={saving} icon={<Save className="h-4 w-4" />}>Save changes</Button></div>
      </form>
      <section className="mt-6 rounded-2xl border border-negative/25 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-negative-soft text-negative"><Trash2 className="h-5 w-5" /></span><div><h2 className="font-semibold">Delete this group</h2><p className="mt-1 text-sm leading-6 text-ink-2">Deleting removes the group and its ability to be accessed. This cannot be undone.</p></div></div>
        {outstanding.length > 0 ? <Alert tone="warning" title="Settle outstanding balances first" className="mt-4"><ul className="mt-1 list-disc pl-5">{outstanding.map((member) => <li key={member.userId}>{member.userName}: {member.netBalance > 0 ? 'should receive ' : 'owes '}{formatMoney(Math.abs(member.netBalance))}</li>)}</ul></Alert> : <p className="mt-4 rounded-lg bg-positive-soft p-3 text-sm text-positive">No outstanding balances detected in this group.</p>}
        <div className="mt-4 flex justify-end"><Button variant="secondary" disabled={outstanding.length > 0 || deleting} loading={deleting} onClick={() => void remove()} icon={<AlertTriangle className="h-4 w-4" />}>Delete group</Button></div>
      </section>
    </>
  );
}
