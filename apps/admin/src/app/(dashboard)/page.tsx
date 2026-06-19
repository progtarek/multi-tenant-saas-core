import { adminDb } from '@sword/db';
import { OrgTable } from '@/components/org-table';

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border p-4">
      <div className="text-2xl font-bold">{value}</div>
      <div className="text-muted-foreground text-xs">{label}</div>
    </div>
  );
}

export default async function AdminDashboard() {
  const [metrics, orgs, adminAudit] = await Promise.all([
    adminDb.platformMetrics(),
    adminDb.listOrganizationsWithStatus(),
    adminDb.listAdminAudit(20),
  ]);

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-xl font-semibold">Platform</h1>
        <div className="mt-3 grid grid-cols-3 gap-3">
          <Metric label="Organizations" value={metrics.organizations} />
          <Metric label="Users" value={metrics.users} />
          <Metric label="Memberships" value={metrics.members} />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-muted-foreground text-sm font-medium">Organizations</h2>
        <OrgTable
          orgs={orgs.map((o) => ({
            id: o.id,
            name: o.name,
            slug: o.slug,
            memberCount: o.memberCount,
            suspended: o.suspended,
          }))}
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-muted-foreground text-sm font-medium">Recent admin actions</h2>
        {adminAudit.length === 0 ? (
          <p className="text-muted-foreground text-sm">No admin actions yet.</p>
        ) : (
          <ul className="divide-y rounded-md border text-sm">
            {adminAudit.map((a) => (
              <li key={a.id} className="flex flex-wrap justify-between gap-2 px-3 py-2">
                <span className="font-medium">{a.action}</span>
                <span className="text-muted-foreground">{a.targetId ?? ''}</span>
                <span className="text-muted-foreground">{a.createdAt.toISOString()}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
