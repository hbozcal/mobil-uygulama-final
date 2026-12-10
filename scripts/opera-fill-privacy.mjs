const wsUrl = process.argv[2];
const pageUrl = process.argv[3];
const privacyUrl = process.argv[4];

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
    await send('DOM.enable');
    await send('Input.enable').catch(() => {});
    await send('Page.navigate', { url: pageUrl });
    await new Promise((r) => setTimeout(r, 12000));

    // Locate visible text-ish input via CDP DOM
    const doc = await send('DOM.getDocument', { depth: -1 });
    const search = await send('DOM.performSearch', {
      query: 'input',
      includeUserAgentShadowDOM: true,
    });
    const found = await send('DOM.getSearchResults', {
      searchId: search.searchId,
      fromIndex: 0,
      toIndex: Math.min(search.resultCount || 0, 30),
    });
    console.log('INPUT_NODES', found.nodeIds?.length || 0);

    let filled = false;
    for (const nodeId of found.nodeIds || []) {
      const box = await send('DOM.getBoxModel', { nodeId }).catch(() => null);
      if (!box?.model) continue;
      const attrs = await send('DOM.getAttributes', { nodeId });
      const list = attrs.attributes || [];
      const map = {};
      for (let i = 0; i < list.length; i += 2) map[list[i]] = list[i + 1];
      console.log('ATTR', map.type, map.placeholder, map['aria-label'], map.class);
      const cx = (box.model.content[0] + box.model.content[2]) / 2;
      const cy = (box.model.content[1] + box.model.content[5]) / 2;
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: cx, y: cy, button: 'left', clickCount: 1 });
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: cx, y: cy, button: 'left', clickCount: 1 });
      // select all + type
      await send('Input.dispatchKeyEvent', { type: 'keyDown', commands: ['selectAll'], windowsVirtualKeyCode: 65, code: 'KeyA', key: 'a', modifiers: 2 });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', windowsVirtualKeyCode: 65, code: 'KeyA', key: 'a', modifiers: 2 });
      await send('Input.insertText', { text: privacyUrl });
      filled = true;
      break;
    }

    const valueCheck = await send('Runtime.evaluate', {
      returnByValue: true,
      expression: `Array.from(document.querySelectorAll('input,textarea')).map(el=>({v:el.value,ph:el.placeholder,aria:el.getAttribute('aria-label')}))`,
    });
    console.log('VALUES', JSON.stringify(valueCheck.result?.value, null, 2));

    // Click Kaydet via mouse on button text
    const clickSave = await send('Runtime.evaluate', {
      returnByValue: true,
      expression: `(() => {
        const buttons = Array.from(document.querySelectorAll('button,[role=button]'));
        const save = buttons.find((b) => /^\\s*Kaydet\\s*$/i.test((b.innerText||'').trim()));
        if (!save) return { ok:false, labels: buttons.map(b=>(b.innerText||'').trim()).filter(Boolean).slice(0,40) };
        const r = save.getBoundingClientRect();
        return { ok:true, x:r.x+r.width/2, y:r.y+r.height/2, disabled: !!save.disabled };
      })()`,
    });
    console.log('SAVE_BTN', JSON.stringify(clickSave.result?.value));
    const sb = clickSave.result?.value;
    if (sb?.ok) {
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: sb.x, y: sb.y, button: 'left', clickCount: 1 });
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: sb.x, y: sb.y, button: 'left', clickCount: 1 });
    }

    await new Promise((r) => setTimeout(r, 5000));
    const after = await send('Runtime.evaluate', {
      returnByValue: true,
      expression: `({href:location.href, text:(document.body&&document.body.innerText||'').slice(0,2500), values:Array.from(document.querySelectorAll('input,textarea')).map(el=>el.value)})`,
    });
    console.log('AFTER', JSON.stringify(after.result?.value, null, 2));
    console.log('FILLED_FLAG', filled);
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
