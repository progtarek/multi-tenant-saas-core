import { hasBlogPermission } from '@sword/auth';
import { blogDb } from '@sword/db';
import { headers } from 'next/headers';
import Link from 'next/link';
import { BlogRowActions } from '@/components/blog-row-actions';

export const dynamic = 'force-dynamic';

export default async function BlogListPage() {
  if (!(await hasBlogPermission(await headers(), 'create'))) {
    return <p className="text-muted-foreground text-sm">You don&apos;t have permission to manage the blog.</p>;
  }
  const posts = await blogDb.listAllPosts();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Blog</h1>
        <Link
          href="/blog/new"
          className="bg-primary text-primary-foreground rounded-md px-3 py-1.5 text-sm font-medium"
        >
          New post
        </Link>
      </div>
      {posts.length === 0 ? (
        <p className="text-muted-foreground text-sm">No posts yet.</p>
      ) : (
        <ul className="divide-y rounded-md border">
          {posts.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 px-3 py-2">
              <div className="min-w-0">
                <Link href={`/blog/${p.id}`} className="font-medium hover:underline">
                  {p.title}
                </Link>
                <div className="text-muted-foreground text-xs">
                  {p.status} · {p.locales.join(', ') || '—'} ·{' '}
                  {new Date(p.updatedAt).toLocaleDateString()}
                </div>
              </div>
              <BlogRowActions id={p.id} status={p.status} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
