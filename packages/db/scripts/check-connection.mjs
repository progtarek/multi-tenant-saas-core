import pg from 'pg';

// Quick connectivity probe against DATABASE_URL (pooled endpoint).
// Run via: pnpm --filter @sword/db db:check
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
try {
  const { rows } = await pool.query('select current_database() as db, version() as version');
  console.log('OK — connected to:', rows[0].db);
  console.log('   ', rows[0].version.split(' on ')[0]);
} catch (err) {
  console.error('FAILED:', err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
