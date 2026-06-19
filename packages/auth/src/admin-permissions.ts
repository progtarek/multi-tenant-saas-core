import { createAccessControl } from 'better-auth/plugins/access';
import { adminAc, defaultStatements, userAc } from 'better-auth/plugins/admin/access';

/**
 * Admin-plugin access control extended with a `blog` resource so platform admins
 * can be granted granular blog authoring rights. Checked via
 * `auth.api.userHasPermission({ permissions: { blog: [...] } })`.
 */
export const adminStatement = {
  ...defaultStatements,
  blog: ['create', 'update', 'delete', 'publish'],
} as const;

export const adminAccess = createAccessControl(adminStatement);

export const adminRoles = {
  admin: adminAccess.newRole({
    ...adminAc.statements,
    blog: ['create', 'update', 'delete', 'publish'],
  }),
  user: adminAccess.newRole({ ...userAc.statements }),
};
