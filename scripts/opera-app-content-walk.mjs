const wsUrl = process.argv[2];
const overview =
  'https://play.google.com/console/u/8/developers/5744858189080993440/app/4974650314963862908/app-content/overview';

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
    await send('Page.navigate', { url: overview });
    await new Promise((r) => setTimeout(r, 12000));

    // Click Tamamlananlar
    await send('Runtime.evaluate', {
      expression: `(() => {
        const el = Array.from(document.querySelectorAll('button,[role=tab],a')).find((e) =>
          /Tamamlananlar/i.test(e.innerText || ''),
        );
        if (el) el.click();
        return !!(el);
      })()`,
      returnByValue: true,
    });
    await new Promise((r) => setTimeout(r, 5000));

    const info = await send('Runtime.evaluate', {
      returnByValue: true,
      expression: `(() => {
        const text = document.body.innerText;
        const links = Array.from(document.querySelectorAll('a[href],button')).map((e) => ({
          t: (e.innerText || '').trim().slice(0, 120),
          h: e.href || null,
        })).filter((x) => x.t);
        return {
          text: text.slice(0, 4000),
          interesting: links.filter((x) =>
            /gizlilik|veri|privacy|safety|güvenlik|beyan|politika|data/i.test(x.t + (x.h || '')),
          ).slice(0, 40),
        };
      })()`,
    });
    console.log(JSON.stringify(info.result?.value, null, 2));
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
