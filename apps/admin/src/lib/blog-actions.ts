'use server';

import { auth, hasBlogPermission } from '@sword/auth';
import { blogDb } from '@sword/db';
import { headers } from 'next/headers';
import sanitizeHtml from 'sanitize-html';

type Result = { ok?: boolean; id?: string; error?: string };

export interface TranslationDraft {
  locale: string;
  title: string;
  slug: string;
  excerpt: string;
  bodyHtml: string;
  metaTitle?: string;
  metaDescription?: string;
}
export interface PostDraft {
  status: 'draft' | 'published';
  coverImageUrl?: string;
  translations: TranslationDraft[];
}

const SANITIZE: sanitizeHtml.IOptions = {
  allowedTags: [
    'h1', 'h2', 'h3', 'h4', 'p', 'ul', 'ol', 'li', 'strong', 'em', 'b', 'i', 'u', 's',
    'a', 'blockquote', 'code', 'pre', 'br', 'hr', 'img',
  ],
  allowedAttributes: { a: ['href', 'target', 'rel'], img: ['src', 'alt'] },
  allowedSchemes: ['http', 'https', 'mailto'],
};

function sanitizeDraft(input: PostDraft) {
  return {
    status: input.status,
    coverImageUrl: input.coverImageUrl?.trim() || null,
    translations: input.translations.map((t) => ({
      locale: t.locale,
      title: t.title.trim(),
      slug: t.slug.trim(),
      excerpt: t.excerpt.trim(),
      bodyHtml: sanitizeHtml(t.bodyHtml, SANITIZE),
      metaTitle: t.metaTitle?.trim() || null,
      metaDescription: t.metaDescription?.trim() || null,
    })),
  };
}

export async function createBlogPostAction(input: PostDraft): Promise<Result> {
  const h = await headers();
  if (!(await hasBlogPermission(h, 'create'))) return { error: 'Forbidden' };
  const session = await auth.api.getSession({ headers: h });
  try {
    const { id } = await blogDb.createPost({
      ...sanitizeDraft(input),
      authorId: session?.user.id ?? null,
    });
    return { ok: true, id };
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Could not create the post' };
  }
}

export async function updateBlogPostAction(id: string, input: PostDraft): Promise<Result> {
  const h = await headers();
  if (!(await hasBlogPermission(h, 'update'))) return { error: 'Forbidden' };
  try {
    await blogDb.updatePost(id, sanitizeDraft(input));
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Could not save the post' };
  }
}

export async function deleteBlogPostAction(id: string): Promise<Result> {
  const h = await headers();
  if (!(await hasBlogPermission(h, 'delete'))) return { error: 'Forbidden' };
  try {
    await blogDb.deletePost(id);
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Could not delete the post' };
  }
}

export async function setBlogStatusAction(
  id: string,
  status: 'draft' | 'published',
): Promise<Result> {
  const h = await headers();
  if (!(await hasBlogPermission(h, 'publish'))) return { error: 'Forbidden' };
  try {
    await blogDb.setPostStatus(id, status);
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Could not update the status' };
  }
}
