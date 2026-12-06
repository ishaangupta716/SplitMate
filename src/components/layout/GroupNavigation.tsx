import { NavLink } from 'react-router-dom';
import { cn } from '@/lib/cn';

export function GroupNavigation({ groupId }: { groupId: number }) {
  const tabs = [
    { label: 'Overview', to: `/app/groups/${groupId}`, end: true },
    { label: 'Expenses', to: `/app/groups/${groupId}/expenses`, end: false },
    { label: 'Settle up', to: `/app/groups/${groupId}/settle`, end: true },
    { label: 'Members', to: `/app/groups/${groupId}/members`, end: true },
  ];
  return (
    <nav aria-label="Group navigation" className="mb-6 flex gap-1 overflow-x-auto border-b border-line">
      {tabs.map((tab) => <NavLink key={tab.label} to={tab.to} end={tab.end} className={({ isActive }) => cn('shrink-0 border-b-2 px-3 py-3 text-sm font-medium transition-colors', isActive ? 'border-brand-600 text-brand-800' : 'border-transparent text-muted hover:border-line-strong hover:text-ink')}>{tab.label}</NavLink>)}
    </nav>
  );
}
