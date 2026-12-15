const { chromium } = require('playwright');
const BASE = 'https://play.google.com/console/u/8/developers/5744858189080993440/app/4974650314963862908';
(async () => {
  const browser = await chromium.connectOverCDP('http://127.0.0.1:9222', { timeout: 60000 });
  const pages = browser.contexts().flatMap(c => c.pages());
  let target = pages.find(p => p.url().includes('play.google.com/console'));
  if (!target) throw new Error('no play tab');
  await target.bringToFront();

  // Dismiss dialogs / save category if open
  await target.evaluate(() => {
    const modal = document.querySelector('.modal.visible, [role="dialog"]');
    if (modal) {
      const kaydet = Array.from(modal.querySelectorAll('button')).find(x => (x.innerText||'').trim() === 'Kaydet' && !x.disabled);
      if (kaydet) kaydet.click();
    }
  });
  await target.waitForTimeout(2000);
  await target.evaluate(() => {
    const b = Array.from(document.querySelectorAll('button')).find(x => /Şimdi değil|İptal|close/i.test((x.innerText||'')+(x.getAttribute('aria-label')||'')));
    if (b) b.click();
  });
  await target.keyboard.press('Escape');

  // Ensure category is Seyahat ve Yerel
  await target.goto(`${BASE}/store-settings`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await target.waitForTimeout(5000);
  let body = (await target.locator('body').innerText()).replace(/\s+/g,' ');
  console.log('CAT=' + (/Seyahat ve Yerel/.test(body) ? 'Seyahat ve Yerel' : (/Sosyal/.test(body) ? 'Sosyal' : 'UNKNOWN')));
  console.log('STORE=' + body.slice(0, 800));

  if (/Sosyal/.test(body) && !/Seyahat ve Yerel/.test(body)) {
    await target.getByRole('button', { name: /Düzenle/i }).first().click({ force: true });
    await target.waitForTimeout(2500);
    await target.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('[role="button"]')).find(e => e.getAttribute('aria-haspopup')==='listbox' && /Sosyal|Kategori|Seçili/i.test(e.innerText||''));
      if (btn) btn.click();
    });
    await target.waitForTimeout(1200);
    await target.evaluate(() => {
      const el = Array.from(document.querySelectorAll('*')).find(e => (e.innerText||'').trim() === 'Seyahat ve Yerel');
      if (el) el.click();
    });
    await target.waitForTimeout(800);
    await target.evaluate(() => {
      const modal = document.querySelector('.modal.visible, [role="dialog"]') || document.body;
      const b = Array.from(modal.querySelectorAll('button')).find(x => (x.innerText||'').trim() === 'Kaydet' && !x.disabled);
      if (b) b.click();
    });
    await target.waitForTimeout(3500);
    await target.evaluate(() => {
      const b = Array.from(document.querySelectorAll('button')).find(x => /Şimdi değil/i.test(x.innerText||''));
      if (b) b.click();
    });
  }

  await target.goto(`${BASE}/publishing`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await target.waitForTimeout(6000);
  body = (await target.locator('body').innerText()).replace(/\s+/g,' ');
  console.log('PUB=' + body.slice(0, 4500));
  const send = target.getByRole('button', { name: /incelemeye gönder/i });
  console.log('SEND_COUNT=' + await send.count());
  if (await send.count()) console.log('SEND_DISABLED=' + await send.first().isDisabled());

  await target.goto(`${BASE}/tracks/4700629398196686445`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await target.waitForTimeout(5000);
  body = (await target.locator('body').innerText()).replace(/\s+/g,' ');
  console.log('TRACK=' + body.slice(0, 2500));

  await target.goto(`${BASE}/app-dashboard`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await target.waitForTimeout(5000);
  body = (await target.locator('body').innerText()).replace(/\s+/g,' ');
  console.log('DASH=' + body.slice(0, 2500));
})().catch(e => { console.error('ERR', e); process.exit(1); });
