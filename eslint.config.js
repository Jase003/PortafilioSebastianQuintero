import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import reactHooks from 'eslint-plugin-react-hooks'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import globals from 'globals'

export default tseslint.config(
  {
    ignores: ['dist/**', 'node_modules/**', 'coverage/**', '.vercel/**', 'docs/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: {
      globals: { ...globals.browser },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { 'react-hooks': reactHooks, 'jsx-a11y': jsxA11y },
    rules: {
      ...reactHooks.configs.recommended.rules,
      ...jsxA11y.flatConfigs.recommended.rules,
      'no-console': ['error', { allow: ['warn', 'error'] }],
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['api/*', 'api/**', 'db/*', 'db/**'],
              message: 'El frontend no puede importar código del backend ni de la base de datos.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['api/**/*.ts', 'scripts/**/*.ts', 'shared/**/*.ts', 'vite.config.ts'],
    languageOptions: {
      globals: { ...globals.node },
    },
    rules: {
      'no-console': 'off',
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  {
    files: ['public/**/*.js'],
    languageOptions: {
      globals: { ...globals.browser },
    },
  },
  {
    files: ['scripts/**/*.mjs', '*.config.mjs'],
    languageOptions: {
      globals: { ...globals.node },
    },
  },
  {
    files: ['src/components/sections/**/*.{ts,tsx}', 'src/components/ui/**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['api/*', 'api/**', 'db/*', 'db/**'],
              message:
                'El frontend no puede importar código del backend ni de la base de datos.',
            },
            {
              group: ['@/content/**', '@/components/seo/**', '@/pages/**', '@/layouts/**'],
              message:
                'Los componentes presentacionales reciben datos por props; no importan contenido, SEO ni páginas.',
              allowTypeImports: true,
            },
            {
              group: [
                '@/lib/contact-client',
                '@/lib/contact-validation',
                '@/lib/theme',
                '@/lib/seo',
              ],
              message:
                'Los componentes presentacionales no importan API, tema ni SEO.',
              allowTypeImports: true,
            },
          ],
        },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.name=/^use[A-Z]/]",
          message:
            'Los presentacionales no usan hooks: el estado sube al contenedor (ADR-016).',
        },
        {
          selector: 'MetaProperty',
          message: 'Los presentacionales no leen import.meta.env (ADR-016).',
        },
      ],
    },
  },
  {
    files: ['**/*.test.{ts,tsx}', 'vitest.setup.ts'],
    languageOptions: {
      globals: { ...globals.node, ...globals.browser },
    },
  },
)
