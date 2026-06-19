import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema/index';

/**
 * Standard node-postgres pool over the POOLED endpoint. Vanilla `pg` (not Neon's
 * serverless driver) keeps the data layer portable to any Postgres provider.
 * Connects lazily, so importing this module never requires DATABASE_URL — a
 * missing value only fails on the first query.
 */
export const pool = new Pool({ connectionString: process.env.DATABASE_URL });

export const db = drizzle(pool, { schema });

export type DB = typeof db;
