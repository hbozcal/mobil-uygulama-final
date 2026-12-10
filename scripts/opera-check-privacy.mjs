const wsUrl = process.argv[2];
const pageUrl = process.argv[3];
const privacyUrl = process.argv[4] || '';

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
ws.onopen = async () => {
  try {
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Page.navigate', { url: pageUrl });
    await new Promise((r) => setTimeout(r, 11000));

    const expr = `(() => {
      const url = ${JSON.stringify(privacyUrl)};
      const input = document.querySelector('input[aria-label*="Gizlilik"], input.mdc-text-field__input');
      if (!input) return { no: true };
      const proto = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
      input.focus();
      if (url) {
        proto.set.call(input, url);
        input.dispatchEvent(new InputEvent('input', { bubbles: true, data: url, inputType: 'insertFromPaste' }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }
      input.dispatchEvent(new Event('blur', { bubbles: true }));
      const save = Array.from(document.querySelectorAll('button')).find((b) => /Kaydet/i.test(b.innerText || ''));
      const del = Array.from(document.querySelectorAll('button')).find((b) => /^\\s*Sil\\s*$/i.test(b.innerText || ''));
      return {
        value: input.value,
        validity: input.validity ? { valid: input.validity.valid, typeMismatch: input.validity.typeMismatch } : null,
        saveDisabled: save ? save.disabled : null,
        saveAria: save ? save.getAttribute('aria-disabled') : null,
        delDisabled: del ? del.disabled : null,
        body: document.body.innerText.slice(0, 2200),
      };
    })()`;

    const r = await send('Runtime.evaluate', {
      expression: expr,
      returnByValue: true,
      awaitPromise: true,
    });
    console.log(JSON.stringify(r.result?.value, null, 2));

    // If save enabled, click it
    const click = await send('Runtime.evaluate', {
      returnByValue: true,
      expression: `(() => {
        const save = Array.from(document.querySelectorAll('button')).find((b) => /Kaydet/i.test(b.innerText || ''));
        if (!save || save.disabled || save.getAttribute('aria-disabled') === 'true') return { clicked: false, disabled: true };
        save.removeAttribute('disabled');
        save.click();
        return { clicked: true };
      })()`,
    });
    console.log('CLICK', JSON.stringify(click.result?.value));
    await new Promise((r) => setTimeout(r, 4000));
    const after = await send('Runtime.evaluate', {
      returnByValue: true,
      expression: `({text: document.body.innerText.slice(0,2000), value: (document.querySelector('input.mdc-text-field__input')||{}).value})`,
    });
    console.log('AFTER', JSON.stringify(after.result?.value, null, 2));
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
