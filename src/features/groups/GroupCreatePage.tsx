import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, FolderPlus } from 'lucide-react';
import { createGroup } from '@/api/groups.api';
import { toApiError } from '@/api/errors';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { PageTitle } from '@/components/ui/PageTitle';
import { usePageTitle } from '@/hooks/usePageTitle';

export function GroupCreatePage() {
  usePageTitle('Create group');
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) { setError('Enter a group name.'); return; }
    if (name.trim().length > 100 || description.length > 500) { setError('Please check the field lengths.'); return; }
    setError(null);
    setSubmitting(true);
    try {
      const group = await createGroup({ name: name.trim(), description: description.trim() });
      navigate(`/app/groups/${group.id}`, { replace: true });
    } catch (cause) { setError(toApiError(cause).message); }
    finally { setSubmitting(false); }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Link to="/app" className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink"><ArrowLeft className="h-4 w-4" />Back to overview</Link>
      <PageTitle eyebrow="New workspace" title="Create a group" description="Create a shared space for the people you split expenses with." />
      <form onSubmit={submit} className="space-y-5 rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-7">
        {error ? <Alert tone="error">{error}</Alert> : null}
        <TextField label="Group name" placeholder="e.g. Goa trip, Flat 4B, Weekend plans" maxLength={100} autoFocus value={name} onChange={(event) => setName(event.target.value)} />
        <div>
          <label htmlFor="group-description" className="mb-1.5 block text-sm font-medium">Description <span className="font-normal text-muted">(optional)</span></label>
          <textarea id="group-description" rows={4} maxLength={500} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What is this group for?" className="block w-full resize-y rounded-lg border border-line-strong bg-white px-3.5 py-3 text-base outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100" />
          <p className="mt-1 text-right text-xs text-muted">{description.length}/500</p>
        </div>
        <div className="rounded-xl bg-brand-50 p-4 text-sm leading-6 text-brand-800"><p className="font-semibold">You will be the group owner.</p><p className="mt-1">You can add existing SplitMate users by email after creating the group.</p></div>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end"><Link to="/app" className="inline-flex h-11 items-center justify-center rounded-lg border border-line bg-white px-5 text-sm font-medium hover:bg-panel">Cancel</Link><Button type="submit" loading={submitting} icon={<FolderPlus className="h-4 w-4" />}>Create group</Button></div>
      </form>
    </div>
  );
}
