import { hasBlogPermission } from '@sword/auth';
import { headers } from 'next/headers';
import { BlogPostForm } from '@/components/blog-post-form';

export const dynamic = 'force-dynamic';

export default async function NewBlogPostPage() {
  if (!(await hasBlogPermission(await headers(), 'create'))) {
    return <p className="text-muted-foreground text-sm">Not authorized.</p>;
  }
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">New post</h1>
      <BlogPostForm />
    </div>
  );
}
