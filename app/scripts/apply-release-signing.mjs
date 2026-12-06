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
if (text.includes('keystorePropertiesFile')) {
  console.log('signing zaten uygulanmış');
  process.exit(0);
}

const inject = `
def keystorePropertiesFile = rootProject.file("keystore.properties")
def keystoreProperties = new Properties()
if (keystorePropertiesFile.exists()) {
    keystoreProperties.load(new FileInputStream(keystorePropertiesFile))
}
`;

text = text.replace(
  /def jscFlavor = [^\n]+\n/,
  (m) => `${m}${inject}\n`,
);

if (!text.includes('signingConfigs {')) {
  console.error('signingConfigs bloğu bulunamadı');
  process.exit(1);
}

text = text.replace(
  /signingConfigs \{\s*debug \{[\s\S]*?\}\s*\}/,
  `signingConfigs {
        debug {
            storeFile file('debug.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }
        release {
            if (keystorePropertiesFile.exists()) {
                keyAlias keystoreProperties['keyAlias']
                keyPassword keystoreProperties['keyPassword']
                storeFile file(keystoreProperties['storeFile'])
                storePassword keystoreProperties['storePassword']
            }
        }
    }`,
);

text = text.replace(
  /release \{[\s\S]*?signingConfig signingConfigs\.debug/,
  (m) => m.replace('signingConfigs.debug', 'signingConfigs.release'),
);

fs.writeFileSync(appGradle, text);
console.log('release signing uygulandı');
