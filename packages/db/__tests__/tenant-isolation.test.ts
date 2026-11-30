import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { pool } from '../src/client';
import { tenant } from '../src/dal';

const HAS_DB = Boolean(process.env.DATABASE_URL);
if (!HAS_DB && process.env.CI) throw new Error('DATABASE_URL must be set in CI');
if (!HAS_DB) {
  console.warn(
    '[tenant-isolation] DATABASE_URL not set — skipping. Set it in CI (e.g. a Neon test branch) to enforce the #1 risk.',
  );
}

// Guards the #1 stated risk: a DAL bypass that leaks across organizations,
// plus the RLS backstop (FORCE ROW LEVEL SECURITY in the baseline migration).
describe.skipIf(!HAS_DB)('cross-tenant isolation (DAL + RLS)', () => {
  const suffix = Date.now().toString(36);
  const orgX = `iso-x-${suffix}`;
  const orgY = `iso-y-${suffix}`;
  let auditXId = '';
  let auditYId = '';
  let rlsForced = false;

  beforeAll(async () => {
    const rls = await pool.query(
      "select relforcerowsecurity from pg_class where relname = 'audit_log'",
    );
    rlsForced = rls.rows[0]?.relforcerowsecurity === true;
    await pool.query(
      'insert into organization (id, name, slug, created_at) values ($1,$1,$1, now()), ($2,$2,$2, now())',
      [orgX, orgY],
    );
    auditXId = (await tenant({ organizationId: orgX, userId: null }).recordAudit({
      action: 'seed',
      resourceType: 'test',
    })).id;
    auditYId = (await tenant({ organizationId: orgY, userId: null }).recordAudit({
      action: 'seed',
      resourceType: 'test',
    })).id;
  });

  afterAll(async () => {
    await pool.query('delete from organization where id in ($1,$2)', [orgX, orgY]); // cascade cleans audit
    await pool.end();
  });

  // --- App-layer (DAL) scoping — the primary control ---
  it('a caller scoped to org X cannot read org Y rows via a crafted id', async () => {
    const asX = tenant({ organizationId: orgX, userId: null });
    await expect(asX.getAuditById(auditXId)).resolves.not.toBeNull();
    await expect(asX.getAuditById(auditYId)).resolves.toBeNull();
  });

  it('listAudit returns only the active org rows', async () => {
    const rows = await tenant({ organizationId: orgX, userId: null }).listAudit();
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.organizationId === orgX)).toBe(true);
  });

  // --- DB-layer (RLS) backstop: needs DATABASE_URL to be a NOBYPASSRLS role (app_user) ---
  it('RLS: a raw query without the org GUC returns 0 rows', async () => {
    expect(rlsForced).toBe(true);
    const r = await pool.query('select id from audit_log where id = $1', [auditXId]);
    expect(r.rows.length).toBe(0);
  });

  it('RLS: append-only — UPDATE affects 0 rows even with the GUC set', async () => {
    expect(rlsForced).toBe(true);
    const client = await pool.connect();
    try {
      await client.query('begin');
      await client.query("select set_config('app.current_org_id', $1, true)", [orgX]);
      const visible = await client.query('select id from audit_log where id = $1', [auditXId]);
      expect(visible.rows.length).toBe(1); // visible with the correct GUC
      const updated = await client.query("update audit_log set action = 'tampered' where id = $1", [
        auditXId,
      ]);
      expect(updated.rowCount).toBe(0); // no UPDATE policy ⇒ append-only
      await client.query('commit');
    } finally {
      client.release();
    }
  });
});
