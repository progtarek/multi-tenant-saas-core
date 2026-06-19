'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { deleteBlogPostAction, setBlogStatusAction } from '@/lib/blog-actions';

export function BlogRowActions({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function toggle() {
    setBusy(true);
    await setBlogStatusAction(id, status === 'published' ? 'draft' : 'published');
    setBusy(false);
    router.refresh();
  }
  async function remove() {
    if (!window.confirm('Delete this post? This cannot be undone.')) return;
    setBusy(true);
    await deleteBlogPostAction(id);
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="flex shrink-0 gap-2 text-sm">
      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        className="hover:bg-accent rounded-md border px-2 py-1 disabled:opacity-50"
      >
        {status === 'published' ? 'Unpublish' : 'Publish'}
      </button>
      <button
        type="button"
        onClick={remove}
        disabled={busy}
        className="text-destructive hover:bg-accent rounded-md border px-2 py-1 disabled:opacity-50"
      >
        Delete
      </button>
    </div>
  );
}
