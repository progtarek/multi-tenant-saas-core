import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import tseslint from 'typescript-eslint';

/**
 * Shared flat ESLint base for the monorepo (framework-agnostic).
 * Apps/packages extend this via `import base from '@sword/config/eslint'`.
 * App packages additionally spread `@sword/config/eslint-next`.
 * Non-type-aware (recommended) rules only — fast and dependency-light for the CI smoke gate.
 */
export default tseslint.config(
  { ignores: ['**/.next/**', '**/dist/**', '**/node_modules/**', '**/.turbo/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  prettier,
);
