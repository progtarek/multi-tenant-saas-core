import { pool } from '@sword/db';
import { auth } from '../src/auth';

/**
 * Seed (or re-promote) the default platform super-admin.
 * Idempotent: creates the user if missing, then ensures role=admin + verified.
 * Credentials come from env (ADMIN_EMAIL / ADMIN_PASSWORD) — never hard-coded.
 *
 * Run: pnpm --filter @sword/auth seed:admin   (with env loaded)
 */
const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;
const name = process.env.ADMIN_NAME ?? 'Platform Admin';

if (!email || !password) {
  throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set');
}

const existing = await pool.query('select id, role from "user" where email = $1', [email]);
if (existing.rows.length === 0) {
  // Better Auth hashes the password and creates the credential account.
  await auth.api.signUpEmail({ body: { email, password, name } });
  console.log('Created super-admin user:', email);
} else {
  console.log('User already exists:', email, '— ensuring admin role');
}

// Promote to platform super-admin (admin plugin role) + mark verified.
await pool.query('update "user" set role = $1, email_verified = true where email = $2', ['admin', email]);

const after = await pool.query('select email, role, email_verified from "user" where email = $1', [email]);
console.log('Result:', after.rows[0]);

await pool.end();
