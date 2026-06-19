'use client';

import { useRouter } from '@sword/i18n';
import { authClient } from '@/lib/auth-client';

export function OrgSwitcher({
  orgs,
  activeOrgId,
}: {
  orgs: { id: string; name: string }[];
  activeOrgId: string | null;
}) {
  const router = useRouter();
  if (orgs.length <= 1) {
    return null;
  }
  return (
    <select
      className="border-input bg-background rounded-md border px-2 py-1 text-sm"
      value={activeOrgId ?? ''}
      onChange={async (event) => {
        await authClient.organization.setActive({ organizationId: event.target.value });
        router.refresh();
      }}
    >
      {orgs.map((o) => (
        <option key={o.id} value={o.id}>
          {o.name}
        </option>
      ))}
    </select>
  );
}
