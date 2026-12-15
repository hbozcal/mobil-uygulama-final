const wsUrl = process.argv[2];
const url =
  process.argv[3] ||
  'https://play.google.com/console/u/8/developers/5744858189080993440/app/4974650314963862908/app-dashboard';
const waitMs = Number(process.argv[4] || 18000);

if (!wsUrl) {
  console.error('Usage: node opera-tester-count.mjs <wsUrl> [url] [waitMs]');
  process.exit(1);
}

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

ws.onopen = async () => {
  try {
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Page.navigate', { url });
    await new Promise((r) => setTimeout(r, waitMs));
    const r = await send('Runtime.evaluate', {
      expression: `(() => {
        const t = document.body.innerText;
        const compact = t.replace(/\\s+/g, ' ').trim();
        const current = compact.match(/An itibar.?yla\\s+(\\d+)\\s+test kullan/i);
        const lines = t.split(/\\n+/).map((s) => s.trim()).filter(Boolean);
        const interesting = lines.filter((l) =>
          /test|kay.?t|opt|12|14|uretim|üretim|kullan/i.test(l),
        );
        return JSON.stringify({
          currentCount: current ? Number(current[1]) : null,
          interesting,
          snippet: compact.slice(0, 2200),
        }, null, 2);
      })()`,
      returnByValue: true,
    });
    console.log(r.result.value);
  } catch (e) {
    console.error(e);
    process.exit(1);
  } finally {
    ws.close();
    process.exit(0);
  }
};
