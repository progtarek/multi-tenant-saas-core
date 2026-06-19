import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { pool } from '../src/client';
import { tenant } from '../src/dal';

const HAS_DB = Boolean(process.env.DATABASE_URL);
if (!HAS_DB) {
  console.warn(
    '[tenant-isolation] DATABASE_URL not set — skipping. Set it in CI (e.g. a Neon test branch) to enforce the #1 risk.',
  );
}

// Guards the #1 stated risk: a DAL bypass that leaks across organizations.
describe.skipIf(!HAS_DB)('cross-tenant isolation (data-access layer)', () => {
  const suffix = Date.now().toString(36);
  const orgX = `iso-x-${suffix}`;
  const orgY = `iso-y-${suffix}`;
  let auditXId = '';
  let auditYId = '';

  beforeAll(async () => {
    await pool.query(
      'insert into organization (id, name, slug, created_at) values ($1,$1,$1, now()), ($2,$2,$2, now())',
      [orgX, orgY],
    );
    const x = await tenant({ organizationId: orgX, userId: null }).recordAudit({
      action: 'seed',
      resourceType: 'test',
    });
    const y = await tenant({ organizationId: orgY, userId: null }).recordAudit({
      action: 'seed',
      resourceType: 'test',
    });
    auditXId = x.id;
    auditYId = y.id;
  });

  afterAll(async () => {
    await pool.query('delete from organization where id in ($1,$2)', [orgX, orgY]);
    await pool.end();
  });

  it('a caller scoped to org X cannot read org Y rows via a crafted id', async () => {
    const asX = tenant({ organizationId: orgX, userId: null });
    await expect(asX.getAuditById(auditXId)).resolves.not.toBeNull(); // own row visible
    await expect(asX.getAuditById(auditYId)).resolves.toBeNull(); // cross-tenant row hidden
  });

  it('listAudit returns only the active org rows', async () => {
    const rows = await tenant({ organizationId: orgX, userId: null }).listAudit();
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.organizationId === orgX)).toBe(true);
  });
});
