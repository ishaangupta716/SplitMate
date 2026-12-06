import { useEffect, useState } from 'react';
import { NavLink, Outlet, Link, useLocation } from 'react-router-dom';
import { CircleUserRound, LogOut, Plus, WalletCards } from 'lucide-react';
import { getGroups, type Group } from '@/api/groups.api';
import { Avatar } from '@/components/ui/Avatar';
import { Logo } from '@/components/ui/Logo';
import { useAuth, useAuthenticatedUser } from '@/features/auth/useAuth';
import { cn } from '@/lib/cn';

const navClass = ({ isActive }: { isActive: boolean }) => cn(
  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
  isActive ? 'bg-brand-50 text-brand-800' : 'text-ink-2 hover:bg-panel hover:text-ink',
);

export function AppShell() {
  const { user } = useAuthenticatedUser();
  const { logout } = useAuth();
  const location = useLocation();
  const [groups, setGroups] = useState<Group[]>([]);

  useEffect(() => {
    let active = true;
    getGroups().then((items) => { if (active) setGroups(items); }).catch(() => {
      // The dashboard surfaces load failures; the shell can still render navigation.
    });
    return () => { active = false; };
  }, [location.pathname]);

  return (
    <div className="min-h-dvh bg-[#f7f8f7] text-ink">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:shadow-md">Skip to content</a>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-white px-4 py-5 lg:flex">
        <Link to="/app" className="mb-8 px-2"><Logo /></Link>
        <NavLink to="/app" end className={navClass}><WalletCards className="h-4 w-4" />Overview</NavLink>
        <div className="mt-8 flex items-center justify-between px-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Your groups</p>
          <Link to="/app/groups/new" className="rounded-lg p-1.5 text-muted hover:bg-panel hover:text-ink" aria-label="Create group"><Plus className="h-4 w-4" /></Link>
        </div>
        <nav aria-label="Groups" className="mt-2 space-y-1 overflow-y-auto">
          {groups.length === 0 ? <p className="px-3 py-2 text-xs text-muted">Your groups will appear here.</p> : groups.slice(0, 8).map((group) => (
            <NavLink key={group.id} to={`/app/groups/${group.id}`} className={navClass}>
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-brand-50 text-xs font-semibold text-brand-800">{group.name.slice(0, 1).toUpperCase()}</span>
              <span className="truncate">{group.name}</span>
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto space-y-2 border-t border-line pt-4">
          <NavLink to="/app/account" className={navClass}><CircleUserRound className="h-4 w-4" />Account</NavLink>
          <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-ink-2 hover:bg-panel hover:text-ink"><LogOut className="h-4 w-4" />Sign out</button>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-line bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:hidden">
          <Link to="/app" aria-label="SplitMate home"><Logo /></Link>
          <div className="flex items-center gap-2">
            <Link to="/app/groups/new" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-600 px-3 text-sm font-semibold text-white" aria-label="Create group"><Plus className="h-4 w-4" /><span className="hidden sm:inline">New group</span></Link>
            <Link to="/app/account" aria-label={`Account: ${user.name}`} className="rounded-full"><Avatar name={user.name} /></Link>
            <button onClick={logout} aria-label="Sign out" className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-panel hover:text-ink"><LogOut className="h-4 w-4" /></button>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="mx-auto min-h-[calc(100dvh-4rem)] max-w-6xl px-4 py-7 outline-none sm:px-6 sm:py-9 lg:px-10">
          <Outlet />
        </main>
        <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-3 border-t border-line bg-white px-3 py-2 lg:hidden">
          <NavLink to="/app" end className={({ isActive }) => cn('flex flex-col items-center gap-1 py-1 text-xs', isActive ? 'text-brand-700' : 'text-muted')}><WalletCards className="h-5 w-5" />Overview</NavLink>
          <NavLink to="/app/groups/new" className={({ isActive }) => cn('flex flex-col items-center gap-1 py-1 text-xs', isActive ? 'text-brand-700' : 'text-muted')}><Plus className="h-5 w-5" />New group</NavLink>
          <NavLink to="/app/account" className={({ isActive }) => cn('flex flex-col items-center gap-1 py-1 text-xs', isActive ? 'text-brand-700' : 'text-muted')}><CircleUserRound className="h-5 w-5" />Account</NavLink>
        </nav>
        <div className="h-16 lg:hidden" />
      </div>
    </div>
  );
}
