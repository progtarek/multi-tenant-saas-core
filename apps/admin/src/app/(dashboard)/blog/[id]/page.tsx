import { hasBlogPermission } from '@sword/auth';
import { blogDb } from '@sword/db';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { BlogPostForm } from '@/components/blog-post-form';

export const dynamic = 'force-dynamic';

export default async function EditBlogPostPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await hasBlogPermission(await headers(), 'update'))) {
    return <p className="text-muted-foreground text-sm">Not authorized.</p>;
  }
  const { id } = await params;
  const post = await blogDb.getPostForEdit(id);
  if (!post) notFound();
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Edit post</h1>
      <BlogPostForm initial={post} />
    </div>
  );
}
