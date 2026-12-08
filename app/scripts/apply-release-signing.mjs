/**
 * expo prebuild sonrası Play upload imzasını enjekte eder.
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

const marker = '// KOMSU_RELEASE_SIGNING';
const releaseBlock = `
        release {
            ${marker}
            def keystorePropertiesFile = rootProject.file("keystore.properties")
            def keystoreProperties = new Properties()
            keystoreProperties.load(new FileInputStream(keystorePropertiesFile))
            storeFile file(keystoreProperties['storeFile'])
            storePassword keystoreProperties['storePassword']
            keyAlias keystoreProperties['keyAlias']
            keyPassword keystoreProperties['keyPassword']
        }`;

const signingMatch = text.match(/signingConfigs\s*\{/);
if (!signingMatch) {
  console.error('signingConfigs bloğu yok');
  process.exit(1);
}

const start = signingMatch.index;
let depth = 0;
let end = -1;
for (let i = start; i < text.length; i++) {
  if (text[i] === '{') depth++;
  else if (text[i] === '}') {
    depth--;
    if (depth === 0) {
      end = i;
      break;
    }
  }
}
if (end < 0) {
  console.error('signingConfigs kapanışı bulunamadı');
  process.exit(1);
}

const signingBlock = text.slice(start, end + 1);
if (!/release\s*\{/.test(signingBlock)) {
  // debug } ile signingConfigs } arasına release ekle
  text = text.slice(0, end) + releaseBlock + '\n    ' + text.slice(end);
}

// release buildType: debug imzasını bırakma
text = text.replace(
  /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig\s+signingConfigs\.debug/,
  '$1signingConfig signingConfigs.release',
);

// çift satırları tek bırak
text = text.replace(
  /(release\s*\{\s*\n\s*signingConfig\s+signingConfigs\.release\s*\n\s*\/\/[^\n]*\n\s*\/\/[^\n]*\n\s*)signingConfig\s+signingConfigs\.release\s*\n/,
  '$1',
);

if (!text.includes(marker)) {
  console.error('release signing enjekte edilemedi');
  process.exit(1);
}

fs.writeFileSync(appGradle, text);
console.log('release signing uygulandı');
