import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';
import { MDXRemote } from 'next-mdx-remote/rsc';
import { allSlugs, getPost } from '@/lib/blog';

export function generateStaticParams() {
  return allSlugs();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const post = getPost(locale, slug);
  return { title: post?.meta.title ?? 'Blog', description: post?.meta.excerpt };
}

export default async function BlogPost({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const post = getPost(locale, slug);
  if (!post) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-2xl p-8">
      <article className="space-y-4 [&_a]:underline [&_h2]:mt-6 [&_h2]:text-xl [&_h2]:font-semibold [&_li]:my-1 [&_p]:leading-7 [&_ul]:list-disc [&_ul]:ps-6">
        <h1 className="text-3xl font-bold">{post.meta.title}</h1>
        {post.meta.date ? <div className="text-muted-foreground text-sm">{post.meta.date}</div> : null}
        <MDXRemote source={post.content} />
      </article>
    </main>
  );
}
