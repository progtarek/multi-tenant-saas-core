import { sql } from 'drizzle-orm';
import { pgTable, text, timestamp, unique } from 'drizzle-orm/pg-core';
import { user } from './auth';

/**
 * Platform-global blog (NOT org-scoped, so no RLS). Public reads run as the RLS app
 * role (SELECT granted); authoring writes run as the owner via the admin app.
 * One post with per-locale variants in blog_post_translation.
 */
export const blogPost = pgTable('blog_post', {
  id: text('id')
    .primaryKey()
    .default(sql`gen_random_uuid()::text`),
  status: text('status').notNull().default('draft'), // draft | published
  coverImageUrl: text('cover_image_url'),
  authorId: text('author_id').references(() => user.id, { onDelete: 'set null' }),
  publishedAt: timestamp('published_at'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const blogPostTranslation = pgTable(
  'blog_post_translation',
  {
    id: text('id')
      .primaryKey()
      .default(sql`gen_random_uuid()::text`),
    postId: text('post_id')
      .notNull()
      .references(() => blogPost.id, { onDelete: 'cascade' }),
    locale: text('locale').notNull(), // en | ar
    title: text('title').notNull(),
    slug: text('slug').notNull(),
    excerpt: text('excerpt').notNull().default(''),
    bodyHtml: text('body_html').notNull().default(''),
    metaTitle: text('meta_title'),
    metaDescription: text('meta_description'),
  },
  (t) => [
    unique('blog_translation_post_locale').on(t.postId, t.locale),
    unique('blog_translation_locale_slug').on(t.locale, t.slug),
  ],
);
