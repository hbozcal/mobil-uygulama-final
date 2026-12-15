/**
 * Alpha AAB upload via raw CDP (Opera 9222).
 *   node scripts/play-upload-alpha-cdp.cjs [aabPath]
 */
const fs = require('fs');
const path = require('path');
const http = require('http');
const WebSocket = require('ws');

const aabPath = path.resolve(
  process.argv[2] ||
    path.join(__dirname, '../docs/kanit/releases/komsukapisi-1.0.2.aab'),
);
const TRACK =
  'https://play.google.com/console/u/8/developers/5744858189080993440/app/4974650314963862908/tracks/4700629398196686445';
const NOTES =
  '1.0.2 — gelen kutusu rozeti, KVKK, afet banner, tr/en/ar, mahalle yarıçap';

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
  const send = (method, params = {}, timeoutMs = 90000) => {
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

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  if (!fs.existsSync(aabPath)) {
    console.error('AAB missing', aabPath);
    process.exit(1);
  }
  console.log('AAB', aabPath, fs.statSync(aabPath).size);

  const tabs = await get('http://127.0.0.1:9222/json/list');
  const tab = tabs.find(
    (t) =>
      t.type === 'page' &&
      /play\.google\.com\/console\/u\/\d+/.test(t.url || '') &&
      !/accounts\.google|signin/i.test(t.url || ''),
  );
  if (!tab) {
    console.error('No authenticated Play Console tab');
    process.exit(2);
  }
  console.log('TAB', tab.title);
  console.log('URL', tab.url);

  const { ws, send } = await connect(tab.webSocketDebuggerUrl);
  await send('Runtime.enable');
  await send('Page.enable');
  await send('DOM.enable');

  if (!/prepare|releases\/\d+/.test(tab.url)) {
    console.log('NAV', TRACK);
    await send('Page.navigate', { url: TRACK });
    await sleep(8000);
  }

  let href = (
    await send('Runtime.evaluate', {
      expression: 'location.href',
      returnByValue: true,
    })
  ).result.value;
  console.log('HREF', href);
  if (/accounts\.google|signin/i.test(href)) {
    console.error('Signed out');
    process.exit(2);
  }

  // Draft already exists → prefer "Sürümü düzenle" over creating another release.
  const click = await send('Runtime.evaluate', {
    expression: `(() => {
      const labels = ['Sürümü düzenle','Edit release','Yeni sürüm oluştur','Create new release','Uygulama paketlerini yükle'];
      const btns = Array.from(document.querySelectorAll('a,button,[role="button"]'));
      for (const lab of labels) {
        const b = btns.find(x => ((x.innerText||'') + (x.getAttribute('aria-label')||'')).includes(lab));
        if (b) { b.click(); return lab; }
      }
      return null;
    })()`,
    returnByValue: true,
  });
  console.log('CLICK', click.result.value);
  await sleep(10000);

  href = (
    await send('Runtime.evaluate', {
      expression: 'location.href',
      returnByValue: true,
    })
  ).result.value;
  console.log('HREF2', href);

  // Re-fetch document after navigation/click
  let doc = await send('DOM.getDocument', { depth: -1 });
  let search = await send('DOM.querySelectorAll', {
    nodeId: doc.root.nodeId,
    selector: 'input[type="file"]',
  });
  console.log('FILE_NODES', search.nodeIds && search.nodeIds.length);

  if (!search.nodeIds || !search.nodeIds.length) {
    // try clicking upload again
    await send('Runtime.evaluate', {
      expression: `(() => {
        const b = Array.from(document.querySelectorAll('button')).find(x => /yükle|upload|paket/i.test(x.innerText||''));
        if (b) b.click();
        return !!(b);
      })()`,
      returnByValue: true,
    });
    await sleep(3000);
    doc = await send('DOM.getDocument', { depth: -1 });
    search = await send('DOM.querySelectorAll', {
      nodeId: doc.root.nodeId,
      selector: 'input[type="file"]',
    });
    console.log('FILE_NODES2', search.nodeIds && search.nodeIds.length);
  }

  if (!search.nodeIds || !search.nodeIds.length) {
    const body = (
      await send('Runtime.evaluate', {
        expression: 'document.body.innerText.slice(0,3000)',
        returnByValue: true,
      })
    ).result.value;
    console.log('NO_FILE_INPUT', body);
    ws.close();
    process.exit(3);
  }

  const nodeId = search.nodeIds[0];
  console.log('setFileInputFiles nodeId=', nodeId);
  await send('DOM.setFileInputFiles', { nodeId, files: [aabPath] }, 180000);
  console.log('UPLOAD_STARTED');

  for (let i = 0; i < 48; i++) {
    await sleep(5000);
    const text = (
      await send('Runtime.evaluate', {
        expression:
          'document.body.innerText.replace(/\\s+/g," ").slice(0,2200)',
        returnByValue: true,
      })
    ).result.value;
    const has102 = /1\.0\.2/.test(text);
    const busy = /yükleniyor|Uploading|işleniyor|Processing|yükleme devam/i.test(
      text,
    );
    console.log('POLL', i, '1.0.2=', has102, 'busy=', busy);
    if (i % 4 === 0) console.log('SNIP', text.slice(0, 240));
    if (has102 && !busy) break;
  }

  const notes = await send('Runtime.evaluate', {
    expression: `(() => {
      const tas = Array.from(document.querySelectorAll('textarea'));
      const t = tas.find(x => /sürüm notu|release notes/i.test((x.getAttribute('aria-label')||'')+(x.placeholder||''))) || tas.find(x => !x.disabled) || null;
      if (!t) return false;
      const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
      setter.call(t, ${JSON.stringify(NOTES)});
      t.dispatchEvent(new Event('input', { bubbles: true }));
      t.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    })()`,
    returnByValue: true,
  });
  console.log('NOTES', notes.result.value);

  const save = await send('Runtime.evaluate', {
    expression: `(() => {
      const labs = ['Kaydet','Save','Değişiklikleri kaydet','İncelemeye gönder','Review release'];
      const btns = Array.from(document.querySelectorAll('button'));
      for (const lab of labs) {
        const b = btns.find(x => (x.innerText||'').trim() === lab && !x.disabled);
        if (b) { b.click(); return lab; }
      }
      return null;
    })()`,
    returnByValue: true,
  });
  console.log('SAVE', save.result.value);
  await sleep(6000);

  const finalText = (
    await send('Runtime.evaluate', {
      expression:
        '({href:location.href,text:document.body.innerText.replace(/\\s+/g," ").slice(0,3500)})',
      returnByValue: true,
    })
  ).result.value;
  console.log('FINAL', JSON.stringify(finalText, null, 2));
  ws.close();
})().catch((e) => {
  console.error('ERR', e);
  process.exit(1);
});
