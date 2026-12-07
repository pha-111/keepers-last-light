// Full playthrough test: drives the real game in headless Chrome over CDP,
// clicking real screen coordinates (mouse events), and checks the puzzle chain.
// Usage: node dev/playtest.mjs [url]
// Exits 0 when every step passes, 1 otherwise.
const CHROME = '/home/hatch/workspace/makefun-cooking/dl/chrome-headless-shell-linux64/chrome-headless-shell';
const PORT = 9222;
const GAME_URL = process.argv[2] ?? 'http://127.0.0.1:8901/index.html';

import { spawn } from 'node:child_process';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let stepNo = 0;
const results = [];
function check(name, ok, detail = '') {
  stepNo += 1;
  results.push({ step: stepNo, name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${stepNo}. ${name}${detail ? ' — ' + detail : ''}`);
}

// ---- launch headless chrome ----
const chrome = spawn(CHROME, [
  '--headless', '--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
  `--remote-debugging-port=${PORT}`, '--window-size=1280,800', 'about:blank',
], { stdio: 'ignore' });

async function getTarget() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const targets = await res.json();
      const page = targets.find((t) => t.type === 'page');
      if (page) return page;
    } catch { /* not up yet */ }
    await sleep(250);
  }
  throw new Error('chrome devtools did not come up');
}

let msgId = 0;
const pending = new Map();
let ws;
const eventHandlers = [];
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++msgId;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}
function onEvent(name, fn) {
  eventHandlers.push({ name, fn });
}

const consoleErrors = [];
let failed = false;
try {
  const target = await getTarget();
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });
  ws.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    } else if (msg.method) {
      for (const h of eventHandlers) if (h.name === msg.method) h.fn(msg.params);
    }
  };
  onEvent('Runtime.exceptionThrown', (p) => {
    consoleErrors.push('EXCEPTION: ' + JSON.stringify(p.exceptionDetails).slice(0, 400));
  });
  onEvent('Runtime.consoleAPICalled', (p) => {
    if (p.type === 'error') consoleErrors.push('CONSOLE ERROR: ' + p.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 300));
  });
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Page.navigate', { url: GAME_URL });
  // wait for the game to be ready
  let ready = false;
  for (let i = 0; i < 60; i++) {
    const r = await send('Runtime.evaluate', { expression: 'window.__game && window.__game.ready', returnByValue: true });
    if (r.result && r.result.value) { ready = true; break; }
    await sleep(250);
  }
  check('game loads and __game.ready', ready);
  if (!ready) throw new Error('game never became ready');

  async function state() {
    const r = await send('Runtime.evaluate', { expression: 'window.__game.state()', returnByValue: true });
    if (r.exceptionDetails) throw new Error('state() threw: ' + JSON.stringify(r.exceptionDetails).slice(0, 300));
    return r.result.value;
  }
  async function waitFor(fn, label, timeoutMs = 15000) {
    const start = Date.now();
    let last;
    while (Date.now() - start < timeoutMs) {
      last = await state();
      if (fn(last)) return last;
      await sleep(200);
    }
    return last;
  }
  async function clickAt(x, y) {
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  }
  async function clickHotspot(id) {
    const r = await send('Runtime.evaluate', {
      expression: `window.__game.screenPos(${JSON.stringify(id)})`, returnByValue: true,
    });
    const pos = r.result.value;
    if (!pos || !pos.visible) throw new Error(`hotspot ${id} has no visible screen position`);
    await clickAt(Math.round(pos.x), Math.round(pos.y));
    return pos;
  }
  async function clickDom(selector) {
    const r = await send('Runtime.evaluate', {
      expression: `(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return null; const b = el.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; })()`,
      returnByValue: true,
    });
    const pos = r.result.value;
    if (!pos) throw new Error(`no element ${selector}`);
    await clickAt(Math.round(pos.x), Math.round(pos.y));
  }
  async function clickInventorySlot(itemId) {
    const r = await send('Runtime.evaluate', {
      expression: `(() => { const slots = [...document.querySelectorAll('#inventory .slot')]; const el = slots.find((s) => s.textContent.includes(${JSON.stringify(itemId === 'oil' ? '油壶' : itemId === 'fish' ? '银鱼' : itemId === 'key' ? '黄铜钥匙' : itemId === 'lens' ? '备用透镜' : itemId === 'watch' ? '怀表' : '海螺')})); if (!el) return null; const b = el.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; })()`,
      returnByValue: true,
    });
    const pos = r.result.value;
    if (!pos) throw new Error(`no inventory slot for ${itemId}`);
    await clickAt(Math.round(pos.x), Math.round(pos.y));
  }

  // 1. title screen -> start
  let s = await state();
  check('title screen visible at start', s.titleVisible);
  await clickDom('#start-btn');
  s = await waitFor((st) => st.dialogueVisible && !st.titleVisible, 'start');
  check('start hides title, Bram speaks', s.dialogueVisible && !s.titleVisible, s.dialogueText.slice(0, 40));
  check('first talk gives the watch', s.inventory.includes('watch'), JSON.stringify(s.inventory));
  // dismiss dialogue
  await clickDom('#dialogue-next');
  await sleep(300);

  // 2. pick up the oil can
  await clickHotspot('oil-can');
  s = await waitFor((st) => st.inventory.includes('oil'), 'oil pickup');
  check('pick up oil can', s.inventory.includes('oil'), JSON.stringify(s.inventory));

  // 3. oil the lamp
  await clickInventorySlot('oil');
  s = await state();
  check('select oil in inventory', s.selected === 'oil');
  await clickHotspot('lamp');
  s = await waitFor((st) => st.flags.lampOiled, 'oil lamp');
  check('oil the lamp', s.flags.lampOiled, s.dialogueText.slice(0, 40));

  // 4. talk to Bram again: he remembers the lamp is oiled
  await clickHotspot('bram');
  s = await waitFor((st) => /灯芯喝上油了/.test(st.dialogueText), 'bram talk');
  check('Bram remembers oiled lamp', /灯芯喝上油了/.test(s.dialogueText), s.dialogueText.slice(0, 50));
  await clickDom('#dialogue-next');
  await sleep(300);

  // 5. take the fish, feed the gull
  await clickHotspot('bucket');
  s = await waitFor((st) => st.inventory.includes('fish'), 'fish pickup');
  check('pick up fish', s.inventory.includes('fish'));
  await clickInventorySlot('fish');
  await clickHotspot('gull');
  s = await waitFor((st) => st.flags.gullFed, 'feed gull');
  check('feed gull, key drops', s.flags.gullFed);

  // 6. take the key, unlock the chest
  await clickHotspot('key');
  s = await waitFor((st) => st.inventory.includes('key'), 'key pickup');
  check('pick up brass key', s.inventory.includes('key'));
  await clickInventorySlot('key');
  await clickHotspot('chest');
  s = await waitFor((st) => st.flags.chestOpen, 'open chest');
  check('unlock chest with key', s.flags.chestOpen);

  // 7. take the lens, fit it
  await clickHotspot('chest');
  s = await waitFor((st) => st.inventory.includes('lens'), 'lens pickup');
  check('take spare lens', s.inventory.includes('lens'));
  await clickInventorySlot('lens');
  await clickHotspot('lamp');
  s = await waitFor((st) => st.flags.lensFitted, 'fit lens');
  check('fit spare lens', s.flags.lensFitted);

  // 8. read the logbook, then try a wrong prism order (must reset)
  await clickHotspot('logbook');
  s = await waitFor((st) => /北方红/.test(st.dialogueText), 'logbook');
  check('logbook gives prism order', /北方红/.test(s.dialogueText), s.dialogueText.slice(0, 50));
  await clickDom('#dialogue-next');
  await sleep(300);
  await clickHotspot('prism-east');
  await sleep(1200);
  s = await state();
  check('wrong prism order resets to 0', s.flags.prismsLit === 0, `prismsLit=${s.flags.prismsLit}`);

  // 9. correct order north -> east -> south
  await clickHotspot('prism-north');
  s = await waitFor((st) => st.flags.prismsLit === 1, 'prism 1');
  check('prism north lights', s.flags.prismsLit === 1);
  await clickHotspot('prism-east');
  s = await waitFor((st) => st.flags.prismsLit === 2, 'prism 2');
  check('prism east lights', s.flags.prismsLit === 2);
  await clickHotspot('prism-south');
  s = await waitFor((st) => st.flags.prismsLit === 3, 'prism 3');
  check('prism south lights, all three lit', s.flags.prismsLit === 3);

  // 10. pull the lever -> ending
  await clickHotspot('lever');
  s = await waitFor((st) => st.endingVisible, 'ending', 20000);
  check('lever lights the beam, ending shows', s.endingVisible && s.flags.ended, JSON.stringify(s.flags));

  // 11. no console errors
  check('no console errors or exceptions', consoleErrors.length === 0, consoleErrors.join(' | ').slice(0, 300));

  console.log(`\n${results.filter((r) => r.ok).length}/${results.length} steps passed`);
  failed = results.some((r) => !r.ok);
} catch (err) {
  console.error('PLAYTEST ERROR:', err.message);
  failed = true;
} finally {
  try { ws && ws.close(); } catch { /* ignore */ }
  chrome.kill();
  process.exit(failed ? 1 : 0);
}
