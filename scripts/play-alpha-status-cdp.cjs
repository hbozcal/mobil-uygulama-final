/** Quick status of Alpha prepare page via Opera CDP. */
const http = require('http');
const WebSocket = require('ws');

function get(url) {
  return new Promise((resolve, reject) => {
    http
      .get(url, (res) => {
        let d = '';
        res.on('data', (c) => (d += c));
        res.on('end', () => {
          try {
            resolve(JSON.parse(d));
          } catch (e) {
            reject(e);
          }
        });
      })
      .on('error', reject);
  });
}

async function connect(wsUrl) {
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
  const send = (method, params = {}, timeoutMs = 120000) => {
    const mid = ++id;
    return new Promise((resolve, reject) => {
      pending.set(mid, { resolve, reject });
      ws.send(JSON.stringify({ id: mid, method, params }));
      setTimeout(() => {
        if (pending.has(mid)) {
          pending.delete(mid);
          reject(new Error('timeout ' + method));
        }
      }, timeoutMs);
    });
  };
  return { ws, send };
}

(async () => {
  const tabs = await get('http://127.0.0.1:9222/json/list');
  const tab =
    tabs.find(
      (t) =>
        t.type === 'page' &&
        /releases\/\d+\/prepare/.test(t.url || ''),
    ) ||
    tabs.find(
      (t) =>
        t.type === 'page' &&
        /console\/u\/\d+/.test(t.url || '') &&
        !/accounts|signin/i.test(t.url || ''),
    );
  if (!tab) {
    console.error('NO_TAB');
    process.exit(2);
  }
  console.log('TAB', tab.title);
  console.log('URL', tab.url);
  const { ws, send } = await connect(tab.webSocketDebuggerUrl);
  await send('Runtime.enable');
  const r = await send('Runtime.evaluate', {
    expression:
      '({href:location.href,text:document.body.innerText.replace(/\\s+/g," ").slice(0,4500)})',
    returnByValue: true,
  });
  console.log(JSON.stringify(r.result.value, null, 2));
  ws.close();
})().catch((e) => {
  console.error('ERR', e);
  process.exit(1);
});
