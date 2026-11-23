// https://docs.expo.dev/guides/using-eslint/
// Lyra's rules from CLAUDE.md that a linter can check. Never silence one of these with an eslint-disable comment;
// if a rule is wrong for a case, change it here, in a pull request, with the reason in a comment.
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

// Note: in flat config, a later block that sets a rule replaces its options for the files it matches (no merging),
// so each block below lists every selector or path it needs.

// Colors live only in the theme (src/ui/theme). Everything else uses tokens.
const colorLiterals = [
  {
    selector: 'Literal[value=/^#([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/]',
    message: 'No literal colors. Use a token from src/ui/theme (CLAUDE.md, design rules).',
  },
  {
    selector: 'Literal[value=/^(rgb|rgba|hsl|hsla)\\(/]',
    message: 'No literal colors. Use a token from src/ui/theme (CLAUDE.md, design rules).',
  },
];

// Every visible string goes through i18n, never written inside JSX.
const jsxText = [
  {
    selector: 'JSXText[value=/\\S/]',
    message: 'No hard-coded UI text. Put it in the translation files and render it through i18n (CLAUDE.md).',
  },
];

const deprecatedImports = [
  { name: 'expo-av', message: 'expo-av is replaced by expo-audio and expo-video.' },
  { name: 'react-test-renderer', message: 'Deprecated for React 19. Use @testing-library/react-native.' },
];

// src/core is pure TypeScript: no React, no React Native, no Expo, no storage or network, no app layers.
const coreForbidden = {
  paths: deprecatedImports,
  patterns: [
    {
      group: ['react', 'react-*', 'react-native', 'react-native-*', '@react-native/*', '@react-native-*/*'],
      message: 'src/core must not import React or React Native (CLAUDE.md).',
    },
    { group: ['expo', 'expo-*', '@expo/*'], message: 'src/core must not import Expo modules (CLAUDE.md).' },
    {
      group: ['@supabase/*', 'zustand', 'zustand/*'],
      message: 'src/core has no storage, network or app state (CLAUDE.md).',
    },
    {
      group: ['@/app/*', '@/data/*', '@/features/*', '@/ui/*', '@/state/*', '@/assets/*'],
      message: 'src/core may only import from src/core (CLAUDE.md).',
    },
  ],
};

module.exports = defineConfig([
  expoConfig,
  { ignores: ['dist/*', 'coverage/*'] },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': ['error', ...colorLiterals, ...jsxText],
      'no-restricted-imports': ['error', { paths: deprecatedImports }],
      'no-console': ['error', { allow: ['warn', 'error'] }],
    },
  },
  {
    files: ['src/ui/theme.ts', 'src/ui/theme/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': ['error', ...jsxText],
    },
  },
  {
    files: ['src/core/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', coreForbidden],
    },
  },
]);
