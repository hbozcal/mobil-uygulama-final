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
    await send('Runtime.evaluate', {
      expression: `Array.from(document.querySelectorAll('button,[role=tab]')).find(e=>/Tamamlananlar/i.test(e.innerText||''))?.click()`,
    });
    await new Promise((r) => setTimeout(r, 5000));
    const rows = await send('Runtime.evaluate', {
      returnByValue: true,
      expression: `(() => {
        const manage = Array.from(document.querySelectorAll('a,button')).filter((e) =>
          /^\\s*Yönet\\s*$/i.test((e.innerText || '').trim()),
        );
        return manage.map((e, i) => {
          const row = e.closest('tr,li,[role=listitem],.particle-table-row,console-table-row,div') || e.parentElement;
          let label = '';
          let p = e.parentElement;
          for (let k = 0; k < 6 && p; k++) {
            const t = (p.innerText || '').split('\\n').map((s) => s.trim()).filter(Boolean);
            if (t.length >= 2) { label = t.slice(0, 6).join(' | '); break; }
            p = p.parentElement;
          }
          return { i, href: e.href || null, label: label.slice(0, 200) };
        });
      })()`,
    });
    console.log(JSON.stringify(rows.result?.value, null, 2));

    // Click first Yönet that looks like privacy/data
    const click = await send('Runtime.evaluate', {
      returnByValue: true,
      expression: `(() => {
        const manage = Array.from(document.querySelectorAll('a,button')).filter((e) =>
          /^\\s*Yönet\\s*$/i.test((e.innerText || '').trim()),
        );
        for (const e of manage) {
          let p = e.parentElement;
          let blob = '';
          for (let k = 0; k < 8 && p; k++) {
            blob += ' ' + (p.innerText || '');
            p = p.parentElement;
          }
          if (/gizlilik|privacy|veri güvenliği|data safety|data.security/i.test(blob)) {
            e.click();
            return { clicked: true, blob: blob.slice(0, 300) };
          }
        }
        if (manage[0]) { manage[0].click(); return { clicked: 'first', n: manage.length }; }
        return { clicked: false };
      })()`,
    });
    console.log('CLICK', JSON.stringify(click.result?.value));
    await new Promise((r) => setTimeout(r, 8000));
    const after = await send('Runtime.evaluate', {
      returnByValue: true,
      expression: `({href: location.href, text: document.body.innerText.slice(0, 3500)})`,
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
