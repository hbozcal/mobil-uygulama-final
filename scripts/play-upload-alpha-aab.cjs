/**
 * Kapalı test (Alpha) AAB yükleme — Opera GX CDP (127.0.0.1:9222).
 *
 * Önkoşul: Opera CDP açık
 *   powershell -File scripts/opera-cdp-start.ps1
 *   npm run play:upload-aab
 *
 * Opera GX'te Playwright connectOverCDP için timeout ≥60s gerekir (20s yetmez).
 */
const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright');

const CDP_HOST = process.env.CDP_HOST || '127.0.0.1';
const CDP_PORT = Number(process.env.CDP_PORT || 9222);
const CDP_URL = `http://${CDP_HOST}:${CDP_PORT}`;
const TRACK =
  process.env.PLAY_TRACK_URL ||
  'https://play.google.com/console/u/8/developers/5744858189080993440/app/4974650314963862908/tracks/4700629398196686445';
const defaultAab = path.resolve(
  __dirname,
  '../docs/kanit/releases/komsukapisi-1.0.2.aab',
);
const aabPath = path.resolve(process.argv[2] || defaultAab);
const releaseNotes =
  process.env.PLAY_RELEASE_NOTES ||
  '1.0.2 — gelen kutusu rozeti, KVKK, afet banner, tr/en/ar, mahalle yarıçap';

function httpJson(url) {
  return new Promise((resolve, reject) => {
    http
      .get(url, (res) => {
        let d = '';
        res.on('data', (c) => (d += c));
        res.on('end', () => {
          try {
            resolve(JSON.parse(d));
          } catch (e) {
            reject(e);
          }
        });
      })
      .on('error', reject);
  });
}

async function assertCdp() {
  try {
    const ver = await httpJson(`${CDP_URL}/json/version`);
    console.log('CDP_OK', ver.Browser || ver['User-Agent'] || 'ok');
    return ver;
  } catch (e) {
    console.error(
      `CDP yok (${CDP_URL}). Önce: powershell -File scripts/opera-cdp-start.ps1`,
    );
    process.exit(3);
  }
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  if (!fs.existsSync(aabPath)) {
    console.error('AAB bulunamadı:', aabPath);
    process.exit(1);
  }
  console.log('AAB', aabPath, fs.statSync(aabPath).size);
  await assertCdp();

  // Opera GX: 20s sık timeout; 90s güvenli
  const browser = await chromium.connectOverCDP(CDP_URL, { timeout: 90000 });
  const ctx = browser.contexts()[0];
  if (!ctx) {
    console.error('CDP context yok');
    process.exit(4);
  }

  const pages = ctx.pages();
  // Girişli Play sekmesi tercih et; sign-in sayfalarını eleme
  let page =
    pages.find(
      (p) =>
        /play\.google\.com\/console/.test(p.url()) &&
        !/accounts\.google\.com|signin/i.test(p.url()) &&
        /Sürüm|hazırla|kanal|track|release/i.test(p.url() + (p.url() || '')),
    ) ||
    pages.find(
      (p) =>
        /play\.google\.com\/console/.test(p.url()) &&
        !/accounts\.google\.com|signin/i.test(p.url()),
    );

  if (!page) {
    page = await ctx.newPage();
  }
  await page.bringToFront();

  // Zaten release hazırlama ekranındaysa gereksiz navigate etme
  const onReleaseUi =
    /tracks\/|releases|app-bundle|hazirla|prepare/i.test(page.url()) ||
    (await page.title().catch(() => '')).match(/Sürüm|hazırla|kanal/i);

  if (!onReleaseUi) {
    await page.goto(TRACK, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await sleep(4000);
  }
  console.log('URL0', page.url());

  if (/accounts\.google\.com|signin/i.test(page.url())) {
    console.error(
      'Play oturumu yok — Opera’da Google ile giriş yap, sonra tekrar: npm run play:upload-aab',
    );
    process.exit(2);
  }

  for (const name of [
    /Yeni sürüm oluştur/i,
    /Create new release/i,
    /Sürümü düzenle/i,
    /Edit release/i,
  ]) {
    const btn = page.getByRole('button', { name });
    if (await btn.count()) {
      console.log('CLICK', String(name));
      await btn.first().click({ force: true }).catch(() => {});
      await sleep(2500);
      break;
    }
  }

  const uploadBtn = page.getByRole('button', {
    name: /Uygulama paketlerini yükle|Upload|Yükle|App bundles/i,
  });
  if (await uploadBtn.count()) {
    await uploadBtn.first().click({ force: true }).catch(() => {});
    await sleep(1500);
  }

  // Angular gizli input: Playwright setInputFiles sık timeout → CDP DOM.setFileInputFiles
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('DOM.enable').catch(() => {});
  const { root } = await cdp.send('DOM.getDocument', { depth: -1 });
  let nodeId = 0;
  for (const sel of [
    'input[type="file"][accept*=".aab"]',
    'input[type="file"][accept*="aab"]',
    'input[type="file"]',
  ]) {
    const q = await cdp.send('DOM.querySelector', {
      nodeId: root.nodeId,
      selector: sel,
    });
    if (q.nodeId) {
      nodeId = q.nodeId;
      console.log('FILE_NODE', sel, nodeId);
      break;
    }
  }
  if (!nodeId) {
    // Son çare: filechooser + yükle butonu
    const chooserP = page.waitForEvent('filechooser', { timeout: 30000 });
    if (await uploadBtn.count()) await uploadBtn.first().click({ force: true });
    const chooser = await chooserP;
    await chooser.setFiles(aabPath);
  } else {
    await cdp.send('DOM.setFileInputFiles', {
      nodeId,
      files: [aabPath],
    });
  }
  console.log('UPLOAD_STARTED', aabPath);

  for (let i = 0; i < 40; i++) {
    await sleep(4000);
    const body = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    const uploading = /yükleniyor|Uploading|işleniyor|Processing/i.test(body);
    const hasVer = /1\.0\.2/.test(body);
    console.log('POLL', i, 'ver=', hasVer, 'busy=', uploading);
    if (hasVer && !uploading) break;
  }

  // Sürüm adı zorunlu (Play validation)
  const nameInput = page.locator(
    'input[aria-label*="Sürüm adı"], input[aria-label*="Release name"], input[name*="releaseName"]',
  );
  if (await nameInput.count()) {
    try {
      await nameInput.first().fill('1.0.2', { timeout: 10000 });
      console.log('RELEASE_NAME_OK');
    } catch (e) {
      console.warn('RELEASE_NAME_SKIP', e.message);
    }
  } else {
    await page.evaluate(() => {
      const labels = [...document.querySelectorAll('label, span, div')].filter((el) =>
        /Sürüm adı|Release name/i.test(el.textContent || ''),
      );
      for (const lab of labels) {
        const root = lab.closest('material-input, .form-field, div') || lab.parentElement;
        const input = root && root.querySelector('input');
        if (input) {
          input.focus();
          input.value = '1.0.2';
          input.dispatchEvent(new Event('input', { bubbles: true }));
          input.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
    });
  }

  const notes = page.locator(
    'textarea[aria-label*="Sürüm notu"], textarea[aria-label*="Release notes"], textarea',
  );
  if (await notes.count()) {
    try {
      await notes.first().fill(releaseNotes, { timeout: 10000 });
      console.log('NOTES_OK');
    } catch (e) {
      console.warn('NOTES_SKIP', e.message);
    }
  }

  // Önce taslak kaydet / ileri
  for (const name of [
    /Taslak olarak kaydet/i,
    /Save as draft/i,
    /İleri/i,
    /Next/i,
    /Kaydet/i,
    /Save/i,
    /İncelemeye gönder/i,
    /Review release/i,
  ]) {
    const btn = page.getByRole('button', { name });
    if (!(await btn.count())) continue;
    const disabled = await btn.first().isDisabled().catch(() => true);
    console.log('BTN', String(name), 'disabled=', disabled);
    if (!disabled) {
      await btn.first().click({ force: true });
      await sleep(4000);
      break;
    }
  }

  console.log('URL', page.url());
  console.log(
    'BODY',
    (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 2000),
  );
  // Bağlantıyı koparma — Opera oturumu kalsın
}

main().catch((e) => {
  console.error('ERR', e);
  process.exit(1);
});
