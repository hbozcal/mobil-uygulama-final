const wsUrl = process.argv[2];
const home = 'https://play.google.com/console/u/8/developers/5744858189080993440/home';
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
    await send('Input.enable').catch(() => {});
    await send('Page.navigate', { url: home });
    await new Promise((r) => setTimeout(r, 12000));

    const click = await send('Runtime.evaluate', {
      returnByValue: true,
      expression: `(() => {
        const el = Array.from(document.querySelectorAll('a,button,div,span')).find((e) =>
          /^\\s*1 sorun\\s*$/i.test((e.innerText || '').trim()) ||
          ((e.innerText || '').includes('1 sorun') && (e.innerText || '').length < 40),
        );
        if (!el) return { ok: false };
        const r = el.getBoundingClientRect();
        el.click();
        return { ok: true, text: (el.innerText || '').trim(), x: r.x + r.width / 2, y: r.y + r.height / 2 };
      })()`,
    });
    console.log('CLICK', JSON.stringify(click.result?.value));
    await new Promise((r) => setTimeout(r, 8000));
    const after = await send('Runtime.evaluate', {
      returnByValue: true,
      expression: `({href: location.href, text: document.body.innerText.slice(0, 3500)})`,
    });
    console.log(JSON.stringify(after.result?.value, null, 2));

    // screenshot
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    const fs = await import('fs');
    fs.writeFileSync(
      'C:/Users/bozca/Desktop/mobil-uygulama-final/docs/kanit/policy-1-sorun-opera.png',
      Buffer.from(shot.data, 'base64'),
    );
    console.log('SHOT_OK');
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
