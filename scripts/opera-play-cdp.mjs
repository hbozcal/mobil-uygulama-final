const wsUrl = process.argv[2];
const target = process.argv[3];
const waitMs = Number(process.argv[4] || 12000);
const evalExpr = process.argv[5] || null;

if (!wsUrl || !target) {
  console.error('Usage: node opera-play-cdp.mjs <wsUrl> <url> [waitMs] [evalExpr]');
  process.exit(1);
}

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
    console.log('navigating', target);
    await send('Page.navigate', { url: target });
    await new Promise((r) => setTimeout(r, waitMs));
    const u = await send('Runtime.evaluate', {
      expression: 'location.href',
      returnByValue: true,
    });
    console.log('HREF', u.result.value);
    if (evalExpr) {
      const r = await send('Runtime.evaluate', {
        expression: evalExpr,
        returnByValue: true,
        awaitPromise: true,
      });
      console.log('EVAL', JSON.stringify(r.result?.value, null, 2));
    } else {
      const r = await send('Runtime.evaluate', {
        expression: 'document.body ? document.body.innerText.slice(0,5000) : "no body"',
        returnByValue: true,
      });
      console.log('TEXT');
      console.log(r.result.value);
    }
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
