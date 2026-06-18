import { sharedClientEnv, sharedRuntimeEnv, sharedServerEnv } from '@sword/config/env';
import { createEnv } from '@t3-oss/env-nextjs';

/** Type-safe environment for apps/admin. Extend in Phase 2 (DB/auth secrets). */
export const env = createEnv({
  server: {
    ...sharedServerEnv,
  },
  client: {
    ...sharedClientEnv,
  },
  runtimeEnv: {
    ...sharedRuntimeEnv,
  },
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
  emptyStringAsUndefined: true,
});
