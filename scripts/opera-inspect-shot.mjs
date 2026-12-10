import fs from 'fs';

const wsUrl = process.argv[2];
const out = process.argv[3] || 'docs/kanit/opera-shot.png';
const nav = process.argv[4] || null;

const ws = new WebSocket(wsUrl);
let id = 1;
const pending = new Map();
function send(method, params = {}) {
  const i = id++;
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error('timeout ' + method)), 45000);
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
    if (nav) {
      await send('Page.navigate', { url: nav });
      await new Promise((r) => setTimeout(r, 12000));
    }
    const r = await send('Runtime.evaluate', {
      returnByValue: true,
      expression: `(() => {
        const save = Array.from(document.querySelectorAll('button')).find((b) =>
          /^\\s*Kaydet\\s*$/i.test((b.innerText || '').trim()),
        );
        return {
          href: location.href,
          title: document.title,
          saveDisabled: save?.disabled ?? null,
          radios: Array.from(document.querySelectorAll('[role=radio]')).map((el) =>
            el.getAttribute('aria-checked'),
          ),
          values: Array.from(document.querySelectorAll('input,textarea'))
            .map((e) => e.value)
            .filter(Boolean)
            .slice(0, 5),
          text: document.body.innerText.slice(0, 1800),
        };
      })()`,
    });
    console.log(JSON.stringify(r.result?.value, null, 2));
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    fs.mkdirSync(out.replace(/[/\\][^/\\]+$/, '') || '.', { recursive: true });
    fs.writeFileSync(out, Buffer.from(shot.data, 'base64'));
    console.log('wrote', out);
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
