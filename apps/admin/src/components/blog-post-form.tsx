'use client';

import { Button, Input } from '@sword/ui';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { createBlogPostAction, updateBlogPostAction } from '@/lib/blog-actions';
import { RichTextEditor } from './rich-text-editor';

type Loc = 'en' | 'ar';
const LOCALES: Loc[] = ['en', 'ar'];
const LABEL: Record<Loc, string> = { en: 'English', ar: 'العربية' };

interface T {
  title: string;
  slug: string;
  excerpt: string;
  bodyHtml: string;
  metaDescription: string;
}
const EMPTY: T = { title: '', slug: '', excerpt: '', bodyHtml: '', metaDescription: '' };

function slugify(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\p{L}\p{N}-]/gu, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export interface BlogPostFormInitial {
  id: string;
  status: string;
  coverImageUrl: string | null;
  translations: {
    locale: string;
    title: string;
    slug: string;
    excerpt: string;
    bodyHtml: string;
    metaDescription?: string | null;
  }[];
}

export function BlogPostForm({ initial }: { initial?: BlogPostFormInitial }) {
  const router = useRouter();
  const seed = useMemo(() => {
    const map: Record<Loc, T> = { en: { ...EMPTY }, ar: { ...EMPTY } };
    for (const t of initial?.translations ?? []) {
      if (t.locale === 'en' || t.locale === 'ar') {
        map[t.locale] = {
          title: t.title,
          slug: t.slug,
          excerpt: t.excerpt,
          bodyHtml: t.bodyHtml,
          metaDescription: t.metaDescription ?? '',
        };
      }
    }
    return map;
  }, [initial]);

  const [tab, setTab] = useState<Loc>('en');
  const [tr, setTr] = useState<Record<Loc, T>>(seed);
  const [cover, setCover] = useState(initial?.coverImageUrl ?? '');
  const [status, setStatus] = useState<'draft' | 'published'>(
    initial?.status === 'published' ? 'published' : 'draft',
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function patch(loc: Loc, p: Partial<T>) {
    setTr((s) => ({ ...s, [loc]: { ...s[loc], ...p } }));
  }
  function onTitle(loc: Loc, title: string) {
    const auto = tr[loc].slug === '' || tr[loc].slug === slugify(tr[loc].title);
    patch(loc, auto ? { title, slug: slugify(title) } : { title });
  }

  async function save() {
    setError(null);
    const translations = LOCALES.filter((l) => tr[l].title.trim() || tr[l].bodyHtml.trim()).map(
      (l) => ({ locale: l, ...tr[l] }),
    );
    if (translations.length === 0) {
      setError('Add a title for at least one language.');
      return;
    }
    if (translations.some((t) => !t.slug.trim())) {
      setError('Each language with content needs a slug.');
      return;
    }
    setSaving(true);
    const payload = { status, coverImageUrl: cover, translations };
    const res = initial
      ? await updateBlogPostAction(initial.id, payload)
      : await createBlogPostAction(payload);
    setSaving(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    router.push('/blog');
    router.refresh();
  }

  const cur = tr[tab];
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-4">
        <label className="flex-1 space-y-1">
          <span className="text-sm font-medium">Cover image URL</span>
          <Input value={cover} onChange={(e) => setCover(e.target.value)} placeholder="https://…" />
        </label>
        <label className="space-y-1">
          <span className="block text-sm font-medium">Status</span>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as 'draft' | 'published')}
            className="border-input bg-background rounded-md border px-2 py-2 text-sm"
          >
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </select>
        </label>
      </div>

      <div className="flex gap-1 border-b">
        {LOCALES.map((l) => (
          <button
            key={l}
            type="button"
            onClick={() => setTab(l)}
            className={
              tab === l
                ? 'border-foreground -mb-px border-b-2 px-3 py-1.5 text-sm font-medium'
                : 'text-muted-foreground -mb-px border-b-2 border-transparent px-3 py-1.5 text-sm'
            }
          >
            {LABEL[l]}
          </button>
        ))}
      </div>

      <div className="space-y-4" dir={tab === 'ar' ? 'rtl' : 'ltr'}>
        <label className="block space-y-1">
          <span className="text-sm font-medium">Title</span>
          <Input value={cur.title} onChange={(e) => onTitle(tab, e.target.value)} />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-medium">Slug</span>
          <Input value={cur.slug} onChange={(e) => patch(tab, { slug: e.target.value })} />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-medium">Excerpt</span>
          <textarea
            value={cur.excerpt}
            onChange={(e) => patch(tab, { excerpt: e.target.value })}
            rows={2}
            className="border-input bg-background w-full rounded-md border px-3 py-2 text-sm"
          />
        </label>
        <div className="space-y-1">
          <span className="text-sm font-medium">Body</span>
          <RichTextEditor
            key={tab}
            value={cur.bodyHtml}
            onChange={(html) => patch(tab, { bodyHtml: html })}
            dir={tab === 'ar' ? 'rtl' : 'ltr'}
          />
        </div>
        <label className="block space-y-1">
          <span className="text-sm font-medium">Meta description (SEO)</span>
          <textarea
            value={cur.metaDescription}
            onChange={(e) => patch(tab, { metaDescription: e.target.value })}
            rows={2}
            className="border-input bg-background w-full rounded-md border px-3 py-2 text-sm"
          />
        </label>
      </div>

      {error ? <p className="text-destructive text-sm">{error}</p> : null}
      <div className="flex gap-3">
        <Button onClick={save} disabled={saving}>
          {saving ? 'Saving…' : initial ? 'Save changes' : 'Create post'}
        </Button>
        <Button variant="outline" onClick={() => router.push('/blog')} disabled={saving}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
