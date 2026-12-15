const http = require('http');
const WebSocket = require('ws');

function get(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let d = '';
      res.on('data', (c) => (d += c));
      res.on('end', () => {
        try {
          resolve(JSON.parse(d));
        } catch (e) {
          reject(e);
        }
      });
    }).on('error', reject);
  });
}

async function connectTarget(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let id = 0;
  const pending = new Map();
  ws.on('message', (raw) => {
    const msg = JSON.parse(raw.toString());
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
    }
  });
  await new Promise((r, j) => {
    ws.on('open', r);
    ws.on('error', j);
  });
  function send(method, params = {}) {
    const mid = ++id;
    return new Promise((resolve, reject) => {
      pending.set(mid, { resolve, reject });
      ws.send(JSON.stringify({ id: mid, method, params }));
      setTimeout(() => {
        if (pending.has(mid)) {
          pending.delete(mid);
          reject(new Error('timeout ' + method));
        }
      }, 45000);
    });
  }
  return { ws, send };
}

(async () => {
  const want = process.argv[2] || 'play.google.com/console';
  const expr =
    process.argv[3] ||
    `(() => ({ url: location.href, title: document.title, text: document.body.innerText.slice(0, 7000) }))()`;
  const navigate = process.argv[4] || '';

  const tabs = await get('http://127.0.0.1:9222/json/list');
  let play = tabs.find((t) => t.url && t.url.includes(want) && t.type === 'page');
  if (!play) {
    play = tabs.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
  }
  if (!play) {
    console.log('NO_TAB');
    process.exit(1);
  }
  console.log('TARGET', play.title);
  console.log('URL', play.url);

  const { ws, send } = await connectTarget(play.webSocketDebuggerUrl);
  await send('Runtime.enable');
  await send('Page.enable');

  if (navigate) {
    await send('Page.navigate', { url: navigate });
    await new Promise((r) => setTimeout(r, 6000));
  }

  const ev = await send('Runtime.evaluate', {
    expression: expr,
    returnByValue: true,
    awaitPromise: true,
  });
  console.log(JSON.stringify(ev.result.value, null, 2));
  ws.close();
})().catch((e) => {
  console.error('ERR', e.message || e);
  process.exit(1);
});
