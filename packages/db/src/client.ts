import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema/index';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL is not set');
}

/**
 * Standard node-postgres pool over the POOLED endpoint.
 * Deliberately the vanilla `pg` driver (not Neon's serverless driver) so the
 * data layer is portable to any Postgres provider — swapping providers is an
 * env-var change, not a code change.
 */
export const pool = new Pool({ connectionString });

export const db = drizzle(pool, { schema });

export type DB = typeof db;
