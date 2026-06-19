import { createAccessControl } from 'better-auth/plugins/access';
import { adminAc, memberAc, ownerAc } from 'better-auth/plugins/organization/access';
import { defaultStatements } from 'better-auth/plugins/organization/access';

/**
 * Permission statement = Better Auth org defaults (organization/member/invitation/ac)
 * plus core resources. Custom per-org roles (Dynamic Access Control) are validated
 * against this statement at runtime.
 *
 * `audit:read`   — view the org audit log (gates the demo role-gated page)
 * `settings:manage` — manage org settings (e.g. per-org 2FA enforcement)
 */
export const statement = {
  ...defaultStatements,
  audit: ['read'],
  settings: ['manage'],
} as const;

export const ac = createAccessControl(statement);

export const roles = {
  owner: ac.newRole({
    ...ownerAc.statements,
    audit: ['read'],
    settings: ['manage'],
  }),
  admin: ac.newRole({
    ...adminAc.statements,
    audit: ['read'],
    settings: ['manage'],
  }),
  member: ac.newRole({
    ...memberAc.statements,
  }),
};
