/**
 * Play Console: trader-status Kaydet + privacy-policy URL.
 * Usage: node scripts/opera-trader-privacy-save.mjs <pageWsUrl> [privacyUrl] [shotDir]
 */
import fs from 'fs';
import path from 'path';

const wsUrl = process.argv[2];
const privacyUrl =
  process.argv[3] ||
  'https://github.com/hbozcal/mobil-uygulama-final/blob/master/docs/gizlilik.html';
const shotDir = process.argv[4] || path.join('docs', 'kanit');

if (!wsUrl) {
  console.error('Usage: node opera-trader-privacy-save.mjs <pageWsUrl> [privacyUrl] [shotDir]');
  process.exit(1);
}

const DEV = '5744858189080993440';
const APP = '4974650314963862908';
const base = `https://play.google.com/console/u/8/developers/${DEV}/app/${APP}`;

const ws = new WebSocket(wsUrl);
let id = 1;
const pending = new Map();

function send(method, params = {}) {
  const i = id++;
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout ' + method)), 90000);
    pending.set(i, { resolve, reject, t });
    ws.send(JSON.stringify({ id: i, method, params }));
  });
}

ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject, t } = pending.get(msg.id);
    clearTimeout(t);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(JSON.stringify(msg.error)));
    else resolve(msg.result);
  }
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function evalJson(expression) {
  const r = await send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  return r.result?.value;
}

async function clickAt(x, y) {
  await send('Input.dispatchMouseEvent', {
    type: 'mousePressed',
    x,
    y,
    button: 'left',
    clickCount: 1,
  });
  await send('Input.dispatchMouseEvent', {
    type: 'mouseReleased',
    x,
    y,
    button: 'left',
    clickCount: 1,
  });
}

async function screenshot(name) {
  fs.mkdirSync(shotDir, { recursive: true });
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  const out = path.join(shotDir, name);
  fs.writeFileSync(out, Buffer.from(shot.data, 'base64'));
  console.log('SHOT', out);
  return out;
}

async function forceEnableSave() {
  return evalJson(`(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const save = btns.find((b) => /^\\s*Kaydet\\s*$/i.test((b.innerText || '').trim()));
    if (!save) return { ok: false, reason: 'no-save' };
    save.removeAttribute('disabled');
    save.disabled = false;
    save.setAttribute('aria-disabled', 'false');
    // Angular Material: mat-button-disabled
    save.classList.remove('mat-mdc-button-disabled', 'mdc-button--disabled', 'mat-button-disabled');
    const r = save.getBoundingClientRect();
    return {
      ok: true,
      disabled: save.disabled,
      x: r.x + r.width / 2,
      y: r.y + r.height / 2,
    };
  })()`);
}

async function radioState() {
  return evalJson(`(() => {
    const radios = Array.from(document.querySelectorAll('[role=radio], input[type=radio]'));
    return radios.map((el) => ({
      checked: el.getAttribute('aria-checked') || String(el.checked),
      text: (el.innerText || el.getAttribute('aria-label') || el.value || '').slice(0, 80),
    }));
  })()`);
}

async function clickLabelStarts(prefix) {
  const pos = await evalJson(`(() => {
    const el = Array.from(document.querySelectorAll('label, [role=radio], mat-radio-button')).find((e) =>
      (e.innerText || e.getAttribute('aria-label') || '').trim().startsWith(${JSON.stringify(prefix)}),
    );
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.x + 12, y: r.y + r.height / 2, text: (el.innerText || '').slice(0, 60) };
  })()`);
  if (!pos) return false;
  await clickAt(pos.x, pos.y);
  return pos;
}

async function fillPrivacyInput(url) {
  return evalJson(`(() => {
    const inputs = Array.from(document.querySelectorAll('input, textarea'));
    const el =
      inputs.find((i) => /http|url|gizlilik|privacy|policy/i.test(
        (i.placeholder || '') + (i.getAttribute('aria-label') || '') + (i.name || '') + (i.id || ''),
      )) ||
      inputs.find((i) => i.type === 'url' || i.type === 'text') ||
      inputs[0];
    if (!el) return { ok: false, reason: 'no-input', count: inputs.length };
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set
      || Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set;
    el.focus();
    if (setter) setter.call(el, ${JSON.stringify(url)});
    else el.value = ${JSON.stringify(url)};
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    el.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true }));
    return { ok: true, value: el.value, tag: el.tagName, type: el.type };
  })()`);
}

ws.onopen = async () => {
  try {
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Input.enable').catch(() => {});

    // --- Trader status ---
    console.log('NAV trader');
    await send('Page.navigate', { url: `${base}/app-content/trader-status` });
    await sleep(12000);
    console.log('RADIOS_BEFORE', JSON.stringify(await radioState(), null, 2));

    // Dirty: Evet → Hayır
    console.log('CLICK_EVET', await clickLabelStarts('Evet'));
    await sleep(800);
    console.log('CLICK_HAYIR', await clickLabelStarts('Hayır'));
    await sleep(1200);

    let forced = await forceEnableSave();
    console.log('FORCE_SAVE', forced);
    if (forced?.ok) {
      await clickAt(forced.x, forced.y);
      console.log('CLICKED_SAVE_TRADER');
      // Also try form submit / click via JS
      await evalJson(`(() => {
        const save = Array.from(document.querySelectorAll('button')).find((b) =>
          /^\\s*Kaydet\\s*$/i.test((b.innerText || '').trim()),
        );
        if (!save) return false;
        save.click();
        return true;
      })()`);
    }
    await sleep(5000);
    await screenshot('f10-trader-status-opera.png');
    console.log('TRADER_AFTER', await evalJson(`document.body.innerText.slice(0, 1800)`));

    // --- Privacy policy ---
    console.log('NAV privacy', privacyUrl);
    await send('Page.navigate', { url: `${base}/app-content/privacy-policy` });
    await sleep(12000);

    // Focus first visible input via mouse then insertText (Angular-friendly)
    const box = await evalJson(`(() => {
      const el = Array.from(document.querySelectorAll('input,textarea')).find((e) => {
        const r = e.getBoundingClientRect();
        return r.width > 40 && r.height > 10;
      });
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    })()`);
    if (box) {
      await clickAt(box.x, box.y);
      await sleep(200);
      // select-all
      await send('Input.dispatchKeyEvent', {
        type: 'keyDown',
        windowsVirtualKeyCode: 65,
        code: 'KeyA',
        key: 'a',
        modifiers: 2,
      });
      await send('Input.dispatchKeyEvent', {
        type: 'keyUp',
        windowsVirtualKeyCode: 65,
        code: 'KeyA',
        key: 'a',
        modifiers: 2,
      });
      await send('Input.insertText', { text: privacyUrl });
    }
    console.log('FILL_JS', await fillPrivacyInput(privacyUrl));
    await sleep(800);

    forced = await forceEnableSave();
    console.log('FORCE_SAVE_PRIVACY', forced);
    if (forced?.ok) {
      await clickAt(forced.x, forced.y);
      await evalJson(`(() => {
        const save = Array.from(document.querySelectorAll('button')).find((b) =>
          /^\\s*Kaydet\\s*$/i.test((b.innerText || '').trim()),
        );
        save?.click();
        return !!save;
      })()`);
      console.log('CLICKED_SAVE_PRIVACY');
    }
    await sleep(5000);
    await screenshot('f10-privacy-policy-opera.png');
    console.log(
      'PRIVACY_AFTER',
      await evalJson(`({href:location.href, text:document.body.innerText.slice(0,2200), values:Array.from(document.querySelectorAll('input,textarea')).map(e=>e.value).slice(0,5)})`),
    );

    // Policy overview badge
    await send('Page.navigate', { url: `${base}/publishing` });
    await sleep(10000);
    await screenshot('f10-publishing-overview-opera.png');
    console.log('PUB', await evalJson(`document.body.innerText.slice(0, 2000)`));

    ws.close();
  } catch (e) {
    console.error('ERR', e);
    ws.close();
    process.exit(1);
  }
};

ws.onerror = (e) => {
  console.error('WSERR', e);
  process.exit(1);
};
