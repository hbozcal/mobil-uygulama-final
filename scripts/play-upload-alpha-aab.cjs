/**
 * Kapalı test (Alpha) kanalına AAB yükler — Opera/Chrome CDP (127.0.0.1:9222) ile.
 * Önkoşul: Play Console’a giriş yapılmış tarayıcı profili.
 *
 *   node scripts/play-upload-alpha-aab.cjs [aabYolu]
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const TRACK =
  'https://play.google.com/console/u/0/developers/5744858189080993440/app/4974650314963862908/tracks/4700629398196686445';
const defaultAab = path.resolve(
  __dirname,
  '../docs/kanit/releases/komsukapisi-1.0.2.aab',
);
const aabPath = path.resolve(process.argv[2] || defaultAab);
const releaseNotes =
  '1.0.2 — gelen kutusu rozeti, KVKK, afet banner, tr/en/ar, mahalle yarıçap';

async function main() {
  if (!fs.existsSync(aabPath)) {
    console.error('AAB bulunamadı:', aabPath);
    process.exit(1);
  }
  const browser = await chromium.connectOverCDP('http://127.0.0.1:9222', {
    timeout: 20000,
  });
  const ctx = browser.contexts()[0] || (await browser.newContext());
  const page =
    ctx.pages().find((p) => p.url().includes('play.google.com')) ||
  ctx.pages()[0] ||
    (await ctx.newPage());
  await page.bringToFront();
  await page.goto(TRACK, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForTimeout(4000);
  if (/accounts\.google\.com|signin/i.test(page.url())) {
    console.error('Play oturumu yok — tarayıcıda Google ile giriş yapıp tekrar dene.');
    process.exit(2);
  }

  const create = page.getByRole('button', {
    name: /Yeni sürüm oluştur|Create new release|Uygulama paketi yükle/i,
  });
  if (await create.count()) {
    await create.first().click({ force: true }).catch(() => {});
    await page.waitForTimeout(2000);
  }

  const uploadBtn = page.getByRole('button', {
    name: /Uygulama paketlerini yükle|Upload|Yükle/i,
  });
  if (await uploadBtn.count()) {
    await uploadBtn.first().click();
  }
  const fileInput = page.locator('input[type="file"]');
  await fileInput.first().setInputFiles(aabPath);
  console.log('Yükleniyor:', aabPath);
  await page.waitForTimeout(15000);

  const notes = page.locator(
    'textarea[aria-label*="Sürüm notu"], textarea[aria-label*="Release notes"]',
  );
  if (await notes.count()) {
    await notes.first().fill(releaseNotes);
  }

  const save = page.getByRole('button', {
    name: /Kaydet|Save|İncelemeye gönder|Review release/i,
  });
  if (await save.count()) {
    const disabled = await save.first().isDisabled();
    console.log('SAVE_BTN disabled=', disabled);
    if (!disabled) await save.first().click();
  }
  await page.waitForTimeout(5000);
  console.log('URL', page.url());
  const body = (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 2000);
  console.log('BODY', body);
}

main().catch((e) => {
  console.error('ERR', e);
  process.exit(1);
});