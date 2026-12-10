// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: [
      'dist/**',
      '.expo/**',
      'android/**',
      'ios/**',
      'node_modules/**',
      'coverage/**',
    ],
  },
  {
    files: ['**/*.{js,jsx,ts,tsx}'],
    rules: {
      'no-empty': ['error', { allowEmptyCatch: false }],
      // RN Animated / async effect kalıpları — Faz 4’te ekran bölünürken sıkılaştır
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
]);
