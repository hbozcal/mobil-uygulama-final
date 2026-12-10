import fs from 'fs';

const wsUrl = process.argv[2];
const privacyUrl =
  process.argv[3] ||
  'https://github.com/hbozcal/mobil-uygulama-final/blob/master/docs/gizlilik.html';
const shot = process.argv[4] || 'docs/kanit/f10-privacy-policy-opera.png';

const DEV = '5744858189080993440';
const APP = '4974650314963862908';
const url = `https://play.google.com/console/u/8/developers/${DEV}/app/${APP}/app-content/privacy-policy`;

const ws = new WebSocket(wsUrl);
let id = 1;
const pending = new Map();
function send(method, params = {}) {
  const i = id++;
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout ' + method)), 60000);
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

ws.onopen = async () => {
  try {
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Input.enable').catch(() => {});
    console.log('nav', url);
    await send('Page.navigate', { url });
    await sleep(14000);

    const box = await send('Runtime.evaluate', {
      returnByValue: true,
      expression: `(() => {
        const el = Array.from(document.querySelectorAll('input,textarea')).find((e) => {
          const r = e.getBoundingClientRect();
          return r.width > 40 && r.height > 10 && e.offsetParent !== null;
        });
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: r.x + Math.min(40, r.width / 2), y: r.y + r.height / 2 };
      })()`,
    });
    console.log('BOX', box.result?.value);
    if (box.result?.value) {
      await clickAt(box.result.value.x, box.result.value.y);
      await sleep(300);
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

    // Also set via native setter for Angular
    const filled = await send('Runtime.evaluate', {
      returnByValue: true,
      expression: `(() => {
        const url = ${JSON.stringify(privacyUrl)};
        const el = Array.from(document.querySelectorAll('input,textarea')).find((e) => {
          const r = e.getBoundingClientRect();
          return r.width > 40 && r.height > 10;
        });
        if (!el) return { ok: false };
        const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
        const desc = Object.getOwnPropertyDescriptor(proto, 'value');
        desc?.set?.call(el, url);
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        return { ok: true, value: el.value };
      })()`,
    });
    console.log('FILLED', filled.result?.value);
    await sleep(1000);

    // Dirty toggle: append space then remove via insert — or click another field
    // Force-enable + click Kaydet (worked for trader)
    const save = await send('Runtime.evaluate', {
      returnByValue: true,
      expression: `(() => {
        const save = Array.from(document.querySelectorAll('button')).find((b) =>
          /^\\s*Kaydet\\s*$/i.test((b.innerText || '').trim()),
        );
        if (!save) return null;
        save.removeAttribute('disabled');
        save.disabled = false;
        save.classList.remove('mat-mdc-button-disabled', 'mdc-button--disabled');
        const r = save.getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2, disabled: save.disabled };
      })()`,
    });
    console.log('SAVE', save.result?.value);
    if (save.result?.value) {
      await clickAt(save.result.value.x, save.result.value.y);
      await send('Runtime.evaluate', {
        expression: `(() => {
          const save = Array.from(document.querySelectorAll('button')).find((b) =>
            /^\\s*Kaydet\\s*$/i.test((b.innerText || '').trim()),
          );
          save?.click();
        })()`,
      });
    }
    await sleep(6000);

    const after = await send('Runtime.evaluate', {
      returnByValue: true,
      expression: `({
        href: location.href,
        values: Array.from(document.querySelectorAll('input,textarea')).map(e=>e.value).slice(0,5),
        saveDisabled: (Array.from(document.querySelectorAll('button')).find(b=>/^\\s*Kaydet\\s*$/i.test((b.innerText||'').trim()))||{}).disabled ?? null,
        text: document.body.innerText.slice(0,2200),
      })`,
    });
    console.log('AFTER', JSON.stringify(after.result?.value, null, 2));

    const png = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(shot, Buffer.from(png.data, 'base64'));
    console.log('wrote', shot);
    ws.close();
  } catch (e) {
    console.error(e);
    ws.close();
    process.exit(1);
  }
};
ws.onerror = (e) => {
  console.error(e);
  process.exit(1);
};
