// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

/**
 * i18n hygiene (docs/i18n.md):
 * - Yeni UI metinleri t('...') ile; hardcoded TR PR’da reddedilir.
 * - İlan title/description kullanıcı içeriğidir — i18n değil.
 * - Aşağıdaki no-restricted-syntax yalnız app/app + src/components’te warn;
 *   build kırmaz (max-warnings). eslint-disable-next-line ile istisna OK.
 */
const turkishUiLiteral = {
  selector:
    "Literal[value=/[çğıöşüÇĞİÖŞÜ]/]:not(ImportDeclaration Literal):not(ExportNamedDeclaration Literal)",
  message:
    'Hardcoded TR UI string — use t(\'...\') (docs/i18n.md). Disable with a short reason if intentional.',
};

const turkishJsxText = {
  selector: 'JSXText[value=/[çğıöşüÇĞİÖŞÜ]/]',
  message:
    'Hardcoded TR JSX text — use t(\'...\') (docs/i18n.md). Disable with a short reason if intentional.',
};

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
      // Kataloglar bilinçli dil metni taşır
      'src/i18n/**',
      'src/data/**',
    ],
  },
  {
    files: ['**/*.{js,jsx,ts,tsx}'],
    rules: {
      'no-empty': ['error', { allowEmptyCatch: false }],
      // RN Animated / async effect kalıpları — Faz 4’te ekran bölünürken sıkılaştır
      'react-hooks/set-state-in-effect': 'warn',
      // i18n: yeni UI metinleri t('...'); hardcoded TR PR’da reddedilir (docs/i18n.md).
      // İlan title/description kullanıcı içeriğidir — i18n değil.
    },
  },
  {
    files: ['app/**/*.{js,jsx,ts,tsx}', 'src/components/**/*.{js,jsx,ts,tsx}'],
    rules: {
      'no-restricted-syntax': ['warn', turkishUiLiteral, turkishJsxText],
    },
  },
]);
