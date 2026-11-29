// @ts-check
import eslint from '@eslint/js';
import boundaries from 'eslint-plugin-boundaries';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

/**
 * Architecture layers (see INICIO-PROYECTO.md §4–5). A module may only reach
 * another module through that module's public `index.ts`.
 */
const architectureElements = [
  { type: 'app', pattern: 'src/app' },
  { type: 'domain', pattern: 'src/domain/*', capture: ['domainArea'] },
  { type: 'schema', pattern: 'src/schema' },
  { type: 'feature', pattern: 'src/features/*', capture: ['featureName'] },
  {
    type: 'infrastructure',
    pattern: 'src/infrastructure/*',
    capture: ['adapterName'],
  },
  { type: 'shared', pattern: 'src/shared/*', capture: ['sharedArea'] },
  { type: 'tests', pattern: 'tests' },
];

const publicEntry = 'index.ts';

/** @param {string | string[]} types */
const publicApiOf = (types) => ({
  to: { element: { types, fileInternalPath: publicEntry } },
});

const dependencyPolicies = [
  // Any module may use its own internals freely.
  { allow: { dependency: { relationship: { to: 'internal' } } } },
  {
    from: { element: { type: 'app' } },
    allow: publicApiOf(['feature', 'domain', 'schema', 'infrastructure', 'shared']),
  },
  {
    from: { element: { type: 'feature' } },
    allow: publicApiOf(['feature', 'domain', 'schema', 'infrastructure', 'shared']),
  },
  {
    from: { element: { type: 'infrastructure' } },
    allow: publicApiOf(['infrastructure', 'domain', 'schema', 'shared']),
  },
  {
    from: { element: { type: 'schema' } },
    allow: publicApiOf(['domain', 'shared']),
  },
  {
    from: { element: { type: 'domain' } },
    allow: publicApiOf(['domain', 'shared']),
  },
  {
    from: { element: { type: 'shared' } },
    allow: publicApiOf('shared'),
  },
  {
    from: { element: { type: 'tests' } },
    allow: { to: { element: { types: '*' } } },
  },
];

/** Libraries that must never leak into the pure layers. */
const frameworkAndVendorImports = [
  { group: ['react', 'react-*', 'react/*'], message: 'domain/ y schema/ no dependen de React.' },
  { group: ['@tanstack/*'], message: 'domain/ y schema/ no dependen de TanStack Query.' },
  { group: ['dexie', 'dexie-*'], message: 'domain/ y schema/ no dependen de IndexedDB.' },
  { group: ['leaflet', 'react-leaflet'], message: 'domain/ y schema/ no dependen del mapa.' },
  {
    group: ['googleapis', '@googleapis/*', 'gapi-script', '@react-oauth/*'],
    message: 'domain/ y schema/ no dependen de Google.',
  },
];

export default tseslint.config(
  {
    ignores: ['dist', 'coverage', 'node_modules', 'playwright-report', 'test-results'],
  },
  eslint.configs.recommended,
  tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    files: ['**/*.{js,mjs}'],
    extends: [tseslint.configs.disableTypeChecked],
    // Plain JS here are Node config files and scripts; without the `globals` package ESLint does
    // not know Node's globals, so undefined names are left to the runtime.
    rules: { 'no-undef': 'off' },
  },
  {
    files: ['src/**/*.{ts,tsx}', 'tests/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks, boundaries },
    settings: {
      'boundaries/elements': architectureElements,
      'boundaries/include': ['src/**/*', 'tests/**/*'],
      'import/resolver': { node: { extensions: ['.ts', '.tsx', '.js'] } },
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'boundaries/dependencies': [2, { default: 'disallow', policies: dependencyPolicies }],
      'boundaries/no-unknown-files': 2,
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/explicit-module-boundary-types': 'off',
      '@typescript-eslint/max-params': ['error', { max: 3 }],
      'no-magic-numbers': 'off',
    },
  },
  {
    files: ['src/domain/**/*.{ts,tsx}', 'src/schema/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: frameworkAndVendorImports }],
    },
  },
);
