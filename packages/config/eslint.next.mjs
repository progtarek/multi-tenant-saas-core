import nextPlugin from '@next/eslint-plugin-next';

/**
 * Next.js (App Router) lint layer — spread this AFTER the base, only in app packages.
 * Kept out of the shared base so non-Next packages don't load the Next plugin.
 */
export default [
  {
    plugins: { '@next/next': nextPlugin },
    rules: {
      ...nextPlugin.configs.recommended.rules,
    },
  },
];
