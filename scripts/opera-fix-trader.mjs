const wsUrl = process.argv[2];
const pageUrl =
  'https://play.google.com/console/u/8/developers/5744858189080993440/app/4974650314963862908/app-content/trader-status';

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

async function clickLabel(text) {
  const pos = await send('Runtime.evaluate', {
    returnByValue: true,
    expression: `(() => {
      const el = Array.from(document.querySelectorAll('label')).find((e) =>
        (e.innerText || '').trim().startsWith(${JSON.stringify(text)}),
      );
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.x + 8, y: r.y + r.height / 2 };
    })()`,
  });
  const p = pos.result?.value;
  if (!p) return false;
  await send('Input.dispatchMouseEvent', {
    type: 'mousePressed',
    x: p.x,
    y: p.y,
    button: 'left',
    clickCount: 1,
  });
  await send('Input.dispatchMouseEvent', {
    type: 'mouseReleased',
    x: p.x,
    y: p.y,
    button: 'left',
    clickCount: 1,
  });
  return true;
}

ws.onopen = async () => {
  try {
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Input.enable').catch(() => {});
    await send('Page.navigate', { url: pageUrl });
    await new Promise((r) => setTimeout(r, 12000));

    // dirty form: Evet then Hayır
    console.log('click Evet', await clickLabel('Evet,'));
    await new Promise((r) => setTimeout(r, 1000));
    console.log('click Hayır', await clickLabel('Hayır,'));
    await new Promise((r) => setTimeout(r, 1500));

    const state = await send('Runtime.evaluate', {
      returnByValue: true,
      expression: `(() => {
        const checked = Array.from(document.querySelectorAll('[role=radio]')).map((el) => el.getAttribute('aria-checked'));
        const save = Array.from(document.querySelectorAll('button')).find((b) =>
          /^\\s*Kaydet\\s*$/i.test((b.innerText || '').trim()),
        );
        const r = save?.getBoundingClientRect();
        return {
          checked,
          saveDisabled: save?.disabled ?? null,
          savePos: r ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null,
          text: document.body.innerText.slice(0, 1200),
        };
      })()`,
    });
    console.log('STATE', JSON.stringify(state.result?.value, null, 2));
    const sp = state.result?.value?.savePos;
    if (sp && state.result?.value?.saveDisabled === false) {
      await send('Input.dispatchMouseEvent', {
        type: 'mousePressed',
        x: sp.x,
        y: sp.y,
        button: 'left',
        clickCount: 1,
      });
      await send('Input.dispatchMouseEvent', {
        type: 'mouseReleased',
        x: sp.x,
        y: sp.y,
        button: 'left',
        clickCount: 1,
      });
      console.log('CLICKED_SAVE');
    }
    await new Promise((r) => setTimeout(r, 8000));
    const after = await send('Runtime.evaluate', {
      returnByValue: true,
      expression: `({href:location.href, text:document.body.innerText.slice(0,2200)})`,
    });
    console.log('AFTER', JSON.stringify(after.result?.value, null, 2));

    // publishing overview + home policy badge
    await send('Page.navigate', {
      url: 'https://play.google.com/console/u/8/developers/5744858189080993440/app/4974650314963862908/publishing',
    });
    await new Promise((r) => setTimeout(r, 10000));
    const pub = await send('Runtime.evaluate', {
      returnByValue: true,
      expression: `document.body.innerText.slice(0,2500)`,
    });
    console.log('PUB', pub.result?.value);

    await send('Page.navigate', {
      url: 'https://play.google.com/console/u/8/developers/5744858189080993440/home',
    });
    await new Promise((r) => setTimeout(r, 10000));
    const home = await send('Runtime.evaluate', {
      returnByValue: true,
      expression: `document.body.innerText.slice(0,1800)`,
    });
    console.log('HOME', home.result?.value);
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
