import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import prettierConfig from 'eslint-config-prettier'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

const ASSET = /\.(css|svg|png|jpe?g|webp|json|woff2)$|\?/

/** Local imports carry their .ts/.tsx extension; package imports carry none. */
const importExtensionsRule = {
  meta: {
    type: 'problem',
    messages: {
      local: "Local import '{{source}}' needs its .ts or .tsx extension.",
      pkg: "Package import '{{source}}' must not have an extension.",
    },
    schema: [],
  },
  create(context) {
    function check(node, source) {
      if (typeof source !== 'string' || ASSET.test(source)) return
      const local =
        source.startsWith('./') ||
        source.startsWith('../') ||
        source.startsWith('@/')
      if (local && !/\.tsx?$/.test(source)) {
        context.report({ node, messageId: 'local', data: { source } })
      }
      if (!local && /\.(tsx?|jsx?)$/.test(source)) {
        context.report({ node, messageId: 'pkg', data: { source } })
      }
    }
    return {
      ImportDeclaration: (node) => check(node, node.source.value),
      ExportNamedDeclaration: (node) =>
        node.source && check(node, node.source.value),
      ExportAllDeclaration: (node) => check(node, node.source.value),
    }
  },
}

export default defineConfig([
  globalIgnores(['dist/**', 'node_modules/**', 'shots/**']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: {
      local: { rules: { 'import-extensions': importExtensionsRule } },
    },
    rules: {
      'local/import-extensions': 'error',
      '@typescript-eslint/consistent-type-assertions': [
        'error',
        { assertionStyle: 'never' },
      ],
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { fixStyle: 'separate-type-imports', prefer: 'type-imports' },
      ],
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'no-console': ['error', { allow: ['warn', 'error'] }],
      'object-shorthand': 'error',
      'prefer-const': 'error',
      'react-refresh/only-export-components': [
        'error',
        { allowConstantExport: true },
      ],
    },
  },
  {
    files: ['scripts/**/*.ts'],
    rules: { 'no-console': 'off' },
  },
  prettierConfig,
])
