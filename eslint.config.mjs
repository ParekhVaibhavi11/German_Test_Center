import js from '@eslint/js';
import globals from 'globals';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';

const commonRules = {
  ...js.configs.recommended.rules,
  'no-empty': ['error', { allowEmptyCatch: true }],
  'no-unused-vars': ['warn', { ignoreRestSiblings: true, argsIgnorePattern: '^_' }],
  'no-console': 'off',
};

export default [
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      '**/coverage/**',
      'backend/data/**',
      'German-tests/**',
    ],
  },
  {
    ...js.configs.recommended,
    files: ['backend/**/*.js', 'scripts/*.mjs', 'frontend/scripts/*.mjs', 'frontend/src/**/*.test.mjs', 'eslint.config.mjs'],
    languageOptions: { globals: globals.node },
    rules: commonRules,
  },
  {
    ...js.configs.recommended,
    files: ['frontend/src/**/*.{js,jsx}'],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    plugins: { react, 'react-hooks': reactHooks },
    rules: {
      ...commonRules,
      'react/jsx-uses-react': 'error',
      'react/jsx-uses-vars': 'error',
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },
  {
    files: ['frontend/vite.config.js', 'frontend/src/**/*.test.js'],
    languageOptions: { globals: globals.node },
  },
];
