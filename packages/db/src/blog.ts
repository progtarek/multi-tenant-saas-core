import { and, desc, eq, inArray } from 'drizzle-orm';
import { db } from './client';
import { blogPost, blogPostTranslation } from './schema/blog';

export type BlogStatus = 'draft' | 'published';

export interface BlogCard {
  slug: string;
  title: string;
  excerpt: string;
  coverImageUrl: string | null;
  publishedAt: Date | null;
}

export interface BlogPostDetail {
  postId: string;
  title: string;
  excerpt: string;
  bodyHtml: string;
  metaTitle: string | null;
  metaDescription: string | null;
  coverImageUrl: string | null;
  publishedAt: Date | null;
  /** Every translation of this post (incl. the current one) — for hreflang + switcher. */
  alternates: { locale: string; slug: string }[];
}

// ----------------------------- public reads (published only) -----------------------------

export async function listPublishedPosts(locale: string): Promise<BlogCard[]> {
  return db
    .select({
      slug: blogPostTranslation.slug,
      title: blogPostTranslation.title,
      excerpt: blogPostTranslation.excerpt,
      coverImageUrl: blogPost.coverImageUrl,
      publishedAt: blogPost.publishedAt,
    })
    .from(blogPost)
    .innerJoin(blogPostTranslation, eq(blogPostTranslation.postId, blogPost.id))
    .where(and(eq(blogPost.status, 'published'), eq(blogPostTranslation.locale, locale)))
    .orderBy(desc(blogPost.publishedAt));
}

export async function getPublishedPost(
  locale: string,
  slug: string,
): Promise<BlogPostDetail | null> {
  const rows = await db
    .select({
      postId: blogPost.id,
      title: blogPostTranslation.title,
      excerpt: blogPostTranslation.excerpt,
      bodyHtml: blogPostTranslation.bodyHtml,
      metaTitle: blogPostTranslation.metaTitle,
      metaDescription: blogPostTranslation.metaDescription,
      coverImageUrl: blogPost.coverImageUrl,
      publishedAt: blogPost.publishedAt,
    })
    .from(blogPostTranslation)
    .innerJoin(blogPost, eq(blogPost.id, blogPostTranslation.postId))
    .where(
      and(
        eq(blogPostTranslation.locale, locale),
        eq(blogPostTranslation.slug, slug),
        eq(blogPost.status, 'published'),
      ),
    )
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  const alternates = await db
    .select({ locale: blogPostTranslation.locale, slug: blogPostTranslation.slug })
    .from(blogPostTranslation)
    .where(eq(blogPostTranslation.postId, row.postId));
  return { ...row, alternates };
}

export async function allPublishedSlugs(): Promise<{ locale: string; slug: string }[]> {
  return db
    .select({ locale: blogPostTranslation.locale, slug: blogPostTranslation.slug })
    .from(blogPostTranslation)
    .innerJoin(blogPost, eq(blogPost.id, blogPostTranslation.postId))
    .where(eq(blogPost.status, 'published'));
}

// ----------------------------- admin writes (owner connection) -----------------------------

export interface AdminBlogListItem {
  id: string;
  status: string;
  updatedAt: Date;
  title: string;
  locales: string[];
}

export async function listAllPosts(): Promise<AdminBlogListItem[]> {
  const posts = await db.select().from(blogPost).orderBy(desc(blogPost.updatedAt));
  if (posts.length === 0) return [];
  const ids = posts.map((p) => p.id);
  const trans = await db
    .select({
      postId: blogPostTranslation.postId,
      locale: blogPostTranslation.locale,
      title: blogPostTranslation.title,
    })
    .from(blogPostTranslation)
    .where(inArray(blogPostTranslation.postId, ids));
  return posts.map((p) => {
    const t = trans.filter((x) => x.postId === p.id);
    return {
      id: p.id,
      status: p.status,
      updatedAt: p.updatedAt,
      title: t.find((x) => x.locale === 'en')?.title ?? t[0]?.title ?? '(untitled)',
      locales: t.map((x) => x.locale),
    };
  });
}

export interface TranslationInput {
  locale: string;
  title: string;
  slug: string;
  excerpt: string;
  bodyHtml: string;
  metaTitle?: string | null;
  metaDescription?: string | null;
}

export interface PostInput {
  status: BlogStatus;
  coverImageUrl?: string | null;
  authorId?: string | null;
  translations: TranslationInput[];
}

export interface PostForEdit {
  id: string;
  status: string;
  coverImageUrl: string | null;
  translations: TranslationInput[];
}

function normalize(t: TranslationInput) {
  return {
    locale: t.locale,
    title: t.title,
    slug: t.slug,
    excerpt: t.excerpt,
    bodyHtml: t.bodyHtml,
    metaTitle: t.metaTitle ?? null,
    metaDescription: t.metaDescription ?? null,
  };
}

export async function getPostForEdit(id: string): Promise<PostForEdit | null> {
  const p = (await db.select().from(blogPost).where(eq(blogPost.id, id)).limit(1))[0];
  if (!p) return null;
  const trans = await db
    .select()
    .from(blogPostTranslation)
    .where(eq(blogPostTranslation.postId, id));
  return {
    id: p.id,
    status: p.status,
    coverImageUrl: p.coverImageUrl,
    translations: trans.map((t) => normalize(t)),
  };
}

export async function createPost(input: PostInput): Promise<{ id: string }> {
  return db.transaction(async (tx) => {
    const inserted = await tx
      .insert(blogPost)
      .values({
        status: input.status,
        coverImageUrl: input.coverImageUrl ?? null,
        authorId: input.authorId ?? null,
        publishedAt: input.status === 'published' ? new Date() : null,
      })
      .returning({ id: blogPost.id });
    const postId = inserted[0]!.id;
    for (const t of input.translations) {
      await tx.insert(blogPostTranslation).values({ postId, ...normalize(t) });
    }
    return { id: postId };
  });
}

export async function updatePost(id: string, input: PostInput): Promise<void> {
  await db.transaction(async (tx) => {
    const existing = (await tx.select().from(blogPost).where(eq(blogPost.id, id)).limit(1))[0];
    await tx
      .update(blogPost)
      .set({
        status: input.status,
        coverImageUrl: input.coverImageUrl ?? null,
        publishedAt: input.status === 'published' ? (existing?.publishedAt ?? new Date()) : null,
        updatedAt: new Date(),
      })
      .where(eq(blogPost.id, id));
    for (const t of input.translations) {
      const values = normalize(t);
      await tx
        .insert(blogPostTranslation)
        .values({ postId: id, ...values })
        .onConflictDoUpdate({
          target: [blogPostTranslation.postId, blogPostTranslation.locale],
          set: values,
        });
    }
  });
}

export async function setPostStatus(id: string, status: BlogStatus): Promise<void> {
  const existing = (await db.select().from(blogPost).where(eq(blogPost.id, id)).limit(1))[0];
  await db
    .update(blogPost)
    .set({
      status,
      publishedAt: status === 'published' ? (existing?.publishedAt ?? new Date()) : null,
      updatedAt: new Date(),
    })
    .where(eq(blogPost.id, id));
}

export async function deletePost(id: string): Promise<void> {
  await db.delete(blogPost).where(eq(blogPost.id, id)); // cascade clears translations
}
