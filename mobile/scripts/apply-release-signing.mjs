/**
 * expo prebuild sonrası Play upload imzasını enjekte eder (`mobile/`).
 * android/keystore.properties bekler.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appGradle = path.join(__dirname, '..', 'android', 'app', 'build.gradle');

if (!fs.existsSync(appGradle)) {
  console.error('android/app/build.gradle yok — önce prebuild çalıştır');
  process.exit(1);
}

let text = fs.readFileSync(appGradle, 'utf8');
if (text.includes('KOMSU_RELEASE_SIGNING')) {
  console.log('signing zaten uygulanmış');
  process.exit(0);
}

const propsPath = path.join(__dirname, '..', 'android', 'keystore.properties');
if (!fs.existsSync(propsPath)) {
  console.error('android/keystore.properties yok');
  process.exit(1);
}

const props = Object.fromEntries(
  fs
    .readFileSync(propsPath, 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.includes('='))
    .map((l) => {
      const i = l.indexOf('=');
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    }),
);

for (const k of ['storeFile', 'storePassword', 'keyAlias', 'keyPassword']) {
  if (!props[k]) {
    console.error(`keystore.properties eksik: ${k}`);
    process.exit(1);
  }
}

// Gradle string escape
const esc = (s) => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'");

const marker = '// KOMSU_RELEASE_SIGNING';
const releaseBlock = `
        release {
            ${marker}
            storeFile file('${esc(props.storeFile)}')
            storePassword '${esc(props.storePassword)}'
            keyAlias '${esc(props.keyAlias)}'
            keyPassword '${esc(props.keyPassword)}'
        }`;

if (!/signingConfigs\s*\{/.test(text)) {
  console.error('signingConfigs bloğu yok');
  process.exit(1);
}

// debug bloğundan sonra release ekle
if (!/signingConfigs\s*\{[\s\S]*release\s*\{/.test(text)) {
  text = text.replace(
    /(signingConfigs\s*\{[\s\S]*?debug\s*\{[\s\S]*?\n\s*\})/,
    `$1${releaseBlock}`,
  );
}

// release buildType debug imzasını bırakmasın
text = text.replace(
  /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig\s+signingConfigs\.debug/,
  '$1signingConfig signingConfigs.release',
);

if (!text.includes('signingConfigs.release') && !text.includes(marker)) {
  console.error('release signing enjekte edilemedi');
  process.exit(1);
}

fs.writeFileSync(appGradle, text);
console.log('release signing uygulandı');