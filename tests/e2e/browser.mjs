// One headless Chrome for the whole run, driven over the DevTools protocol (no extra packages): each check opens
// its own tab with its own size, theme and motion setting. The site's own host and the mail service are mapped to
// a dead address, so nothing a check does can reach the live contact form or send mail.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const CHROME = process.env.CHROME || [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
].find((p) => existsSync(p));

export const launch = async () => {
  if (!CHROME) throw new Error('No Chrome found: set CHROME=/path/to/chrome');
  const port = 9300 + (process.pid % 500); // its own for each run, so parts can run side by side
  const dir = mkdtempSync(join(tmpdir(), 'site-e2e-'));
  const proc = spawn(CHROME, [
    '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--hide-scrollbars',
    '--no-first-run', '--no-default-browser-check', '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
    '--host-resolver-rules=MAP example.com 127.0.0.1:1, MAP *.example.com 127.0.0.1:1, MAP api.resend.com 127.0.0.1:1',
    'about:blank',
  ], { stdio: 'ignore' });
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 100; i++) { try { await fetch(`${base}/json/version`); break; } catch { await wait(100); } }

  const page = async ({ w = 1440, h = 860, theme = 'dark', reduced = false, touch = false } = {}) => {
    const t = await (await fetch(`${base}/json/new?about:blank`, { method: 'PUT' })).json();
    const ws = new WebSocket(t.webSocketDebuggerUrl);
    await new Promise((r, j) => { ws.addEventListener('open', r); ws.addEventListener('error', j); });
    let id = 0; const pend = new Map();
    const errors = []; const requests = [];
    ws.addEventListener('message', (e) => {
      const m = JSON.parse(e.data);
      if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); return; }
      if (m.method === 'Runtime.exceptionThrown') errors.push('exception: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).split('\n')[0]);
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('console.error: ' + m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 200));
      if (m.method === 'Network.requestWillBeSent') requests.push(m.params.request.url);
      if (m.method === 'Network.loadingFailed' && !m.params.canceled && m.params.type !== 'Ping') errors.push(`failed to load (${m.params.errorText}): ${m.params.type}`);
    });
    const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
    const js = async (x) => {
      const r = await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true });
      if (r.result?.exceptionDetails) throw new Error('in page: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text).split('\n')[0]);
      const v = r.result?.result;
      return v && 'unserializableValue' in v ? Number(v.unserializableValue) : v?.value; // -0, NaN, Infinity
    };
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: touch });
    if (touch) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await send('Emulation.setFocusEmulationEnabled', { enabled: true });
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' }] });
    const store = theme === null ? `localStorage.removeItem('theme')` : `localStorage.theme = ${JSON.stringify(theme)}`;
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { ${store} } catch (e) {}` });
    await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable');

    const go = async (url) => {
      const loaded = new Promise((r) => { const on = (e) => { const m = JSON.parse(e.data); if (m.method === 'Page.loadEventFired') { ws.removeEventListener('message', on); r(); } }; ws.addEventListener('message', on); });
      const nav = await send('Page.navigate', { url });
      await Promise.race([loaded, wait(15000)]);
      return nav.result;
    };
    /** Polls an expression until it is truthy; returns its last value */
    const until = async (x, ms = 5000) => { const end = Date.now() + ms; let v; do { v = await js(x); if (v) return v; await wait(50); } while (Date.now() < end); return v; };
    const center = (sel) => js(`(() => { const r = document.querySelector(${JSON.stringify(sel)})?.getBoundingClientRect(); return r && r.width ? [r.left + r.width / 2, r.top + r.height / 2] : null })()`);
    const mouse = (type, x, y, extra = {}) => send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', buttons: type === 'mousePressed' ? 1 : 0, clickCount: 1, ...extra });
    const move = (x, y) => mouse('mouseMoved', x, y);
    const click = async (sel) => {
      const p = typeof sel === 'string' ? await center(sel) : sel;
      if (!p) throw new Error(`nothing to click: ${sel}`);
      await move(...p); await mouse('mousePressed', ...p); await mouse('mouseReleased', ...p);
    };
    /** Both clicks are queued at once, so they stay a double click however busy the computer is */
    const doubleClick = async (sel) => {
      const p = await center(sel);
      if (!p) throw new Error(`nothing to click: ${sel}`);
      await move(...p);
      await Promise.all([1, 2].flatMap((n) => [mouse('mousePressed', ...p, { clickCount: n }), mouse('mouseReleased', ...p, { clickCount: n })]));
    };
    const tap = async (sel) => {
      const p = await center(sel);
      if (!p) throw new Error(`nothing to tap: ${sel}`);
      const pt = [{ x: p[0], y: p[1] }];
      await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt });
      await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    /** A real wheel flick: Lenis keeps gliding for about a second after it */
    const wheel = async (dy = 300, times = 6, at = [w / 2, h / 2]) => {
      for (let i = 0; i < times; i++) { await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: at[0], y: at[1], deltaX: 0, deltaY: dy }); await wait(40); }
    };
    const KEYS = { Escape: 27, Enter: 13, Tab: 9 };
    const key = async (k) => {
      const code = KEYS[k] || 0;
      await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code: k, windowsVirtualKeyCode: code, ...(k === 'Enter' ? { text: '\r' } : {}) });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: k, windowsVirtualKeyCode: code });
    };
    const close = async () => { try { ws.close(); await fetch(`${base}/json/close/${t.id}`); } catch { /* already gone */ } };
    return { send, js, go, until, center, move, click, doubleClick, tap, wheel, key, close, errors, requests, w, h };
  };

  const quit = () => { proc.kill(); try { rmSync(dir, { recursive: true, force: true }); } catch { /* in use */ } };
  return { page, quit };
};
