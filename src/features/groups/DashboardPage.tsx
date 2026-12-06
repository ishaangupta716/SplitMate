import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, FolderPlus, Users } from 'lucide-react';
import { getGroups, type Group } from '@/api/groups.api';
import { toApiError } from '@/api/errors';
import { Alert } from '@/components/ui/Alert';
import { PageTitle } from '@/components/ui/PageTitle';
import { LoadingPanel } from '@/components/ui/LoadingPanel';
import { Avatar } from '@/components/ui/Avatar';
import { useAuthenticatedUser } from '@/features/auth/useAuth';
import { usePageTitle } from '@/hooks/usePageTitle';
import { formatDate } from '@/lib/format';

export function DashboardPage() {
  usePageTitle('Overview');
  const { user } = useAuthenticatedUser();
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try { setGroups(await getGroups()); }
    catch (cause) { setError(toApiError(cause).message); }
    finally { setLoading(false); }
  }

  useEffect(() => { void load(); }, []);

  return (
    <>
      <PageTitle eyebrow="Your workspace" title={`Good day, ${user.name.split(' ')[0]}`} description="Keep shared spending organised, one group at a time." action={<Link to="/app/groups/new" className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700"><FolderPlus className="h-4 w-4" />Create group</Link>} />
      {error ? <Alert tone="error" title="Your groups couldn't be loaded">{error} <button className="ml-2 font-semibold underline" onClick={() => void load()}>Try again</button></Alert> : null}
      {loading ? <LoadingPanel label="Loading your groups" /> : groups.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-line-strong bg-white px-6 py-16 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-50 text-brand-700"><FolderPlus className="h-7 w-7" /></span>
          <h2 className="mt-5 text-lg font-semibold">Start your first group</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink-2">Create a group for a trip, flat, meal or shared plan. You can add other SplitMate users and record expenses inside it.</p>
          <Link to="/app/groups/new" className="mt-6 inline-flex h-10 items-center rounded-lg bg-brand-600 px-5 text-sm font-semibold text-white hover:bg-brand-700">Create your first group</Link>
        </section>
      ) : (
        <>
          <div className="mb-4 flex items-center justify-between"><h2 className="font-semibold">Your groups <span className="ml-1 text-sm font-normal text-muted">({groups.length})</span></h2><span className="text-xs text-muted">Newest first</span></div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {groups.map((group) => (
              <Link key={group.id} to={`/app/groups/${group.id}`} className="group rounded-2xl border border-line bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md motion-reduce:transform-none">
                <div className="flex items-start justify-between gap-3">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-base font-semibold text-brand-800">{group.name.slice(0, 1).toUpperCase()}</span>
                  <ArrowRight className="h-4 w-4 text-muted transition group-hover:translate-x-1 group-hover:text-brand-700" />
                </div>
                <h3 className="mt-4 truncate text-lg font-semibold">{group.name}</h3>
                <p className="mt-1 line-clamp-2 min-h-10 text-sm leading-5 text-muted">{group.description || 'No description added yet.'}</p>
                <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
                  <div className="flex items-center gap-2 text-xs text-muted"><Users className="h-4 w-4" />{group.memberCount} {group.memberCount === 1 ? 'member' : 'members'}</div>
                  <div className="flex -space-x-2">{group.members.slice(0, 4).map((member) => <Avatar key={member.userId} name={member.name} className="h-7 w-7 border-2 border-white text-[10px]" />)}{group.memberCount > 4 ? <span className="grid h-7 w-7 place-items-center rounded-full border-2 border-white bg-panel text-[10px] font-semibold text-muted">+{group.memberCount - 4}</span> : null}</div>
                </div>
                <p className="mt-3 text-xs text-muted">Created {formatDate(group.createdAt)}</p>
              </Link>
            ))}
          </div>
        </>
      )}
    </>
  );
}
