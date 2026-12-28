// Screenshots of the running page from headless Chrome, for looking at the work.
//   node tools/shoot.mjs --page 'uss-claude.html?debug' --size 1600x900 --out /tmp/x  name='js that sets up the view' name2='...'
// Each shot: evaluate the js (may be async), let it settle, save <out>/<name>.jpg. --sheet N also tiles them N across.
// --phone 1 makes it a touch screen, with the on-screen buttons.
// Chrome stays running between calls (port 9333), so repeat calls are quick; --quit stops it.
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
const A = process.argv.slice(2), opt = { page: 'uss-claude.html?debug', size: '1600x900', out: join(tmpdir(), 'shots'), settle: '350', timeout: '20', ready: 'window.__sc&&window.__sc.ready', dpr: '1', q: '88' }, shots = [];
for (let i = 0; i < A.length; i++) { if (A[i] === '--quit') opt.quit = 1; else if (A[i].startsWith('--')) opt[A[i].slice(2)] = A[++i]; else { const k = A[i].indexOf('='); shots.push([A[i].slice(0, k), A[i].slice(k + 1)]); } }
const PORT = +process.env.SHOOT_PORT || 9333, /* another port means another browser, for running tests side by side */ base = `http://127.0.0.1:${PORT}`, sleep = ms => new Promise(r => setTimeout(r, ms));
const up = async () => { try { return await (await fetch(base + '/json/version')).json(); } catch { return null; } };
if (opt.quit) { const v = await up(); if (v) { const w = new WebSocket(v.webSocketDebuggerUrl); w.onopen = () => { w.send(JSON.stringify({ id: 1, method: 'Browser.close' })); setTimeout(() => process.exit(0), 300); }; } else process.exit(0); await sleep(1000); }
if (!await up()) {
  spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(tmpdir(), 'sc-shoot-profile' + (PORT === 9333 ? '' : PORT))}`, '--use-angle=metal', '--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio', '--no-first-run', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { detached: true, stdio: 'ignore' }).unref();
  for (let i = 0; i < 50 && !await up(); i++) await sleep(200);
}
const url = /^\w+:/.test(opt.page) ? opt.page : 'file://' + resolve(opt.page.split('?')[0]) + (opt.page.includes('?') ? '?' + opt.page.split('?').slice(1).join('?') : '');
const t = await (await fetch(`${base}/json/new?about:blank`, { method: 'PUT' })).json(), ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let id = 0; const wait = new Map(), logs = []; ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { const w = wait.get(m.id); wait.delete(m.id); m.error ? w[1](new Error(m.error.message)) : w[0](m.result); } else if (m.method === 'Runtime.exceptionThrown') logs.push('EXC ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text)); else if (m.method === 'Runtime.consoleAPICalled') logs.push(m.params.type + ' ' + m.params.args.map(a => a.value ?? a.description).join(' ')); };
const cdp = (method, params = {}) => new Promise((r, j) => { wait.set(++id, [r, j]); ws.send(JSON.stringify({ id, method, params })); });
const ev = async x => { const r = await cdp('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
const [w, h] = opt.size.split('x').map(Number); let code = 0;
try {
  await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: +opt.dpr, mobile: false }); if (opt.phone) { await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); await cdp('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36' }); }
  const t0 = Date.now(); await cdp('Page.navigate', { url }); let ok = false;
  while (Date.now() - t0 < opt.timeout * 1000) { await sleep(150); try { if (await ev(`!!(${opt.ready})`)) { ok = true; break; } if (logs.some(l => l.startsWith('EXC') || l.includes('Shader Error') || l.startsWith('error'))) break; } catch { } }
  console.log(ok ? `ready in ${((Date.now() - t0) / 1000).toFixed(1)}s` : 'NOT READY'); if (!ok) code = 1;
  mkdirSync(opt.out, { recursive: true }); const files = [];
  if (ok || !shots.length) for (const [n, js] of shots) { try { const r = await ev(`(async()=>{${js.includes('return') || js.includes(';') ? js : 'return ' + js}})()`); if (r !== undefined && r !== null) console.log(n + ':', typeof r === 'string' ? r : JSON.stringify(r)); } catch (e) { console.log(n + ' FAILED:', e.message.slice(0, 900)); code = 1; continue; } if (n.startsWith('_')) continue; await sleep(+opt.settle); const s = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: +opt.q }); const f = join(opt.out, n + '.jpg'); writeFileSync(f, Buffer.from(s.data, 'base64')); files.push(f); }
  if (opt.sheet && files.length) { const c = Math.min(+opt.sheet, files.length), r = Math.ceil(files.length / c), W = Math.round(1900 / c / 2) * 2; execFileSync('ffmpeg', ['-v', 'error', '-y', ...files.flatMap(f => ['-i', f]), '-filter_complex', files.map((_, i) => `[${i}]scale=${W}:-2,setsar=1[a${i}]`).join(';') + ';' + (files.length > 1 ? files.map((_, i) => `[a${i}]`).join('') + `xstack=inputs=${files.length}:layout=${files.map((_, i) => `${Array(i % c).fill('w0').join('+') || 0}_${Array(i / c | 0).fill('h0').join('+') || 0}`).join('|')}:fill=black` : '[a0]null'), '-frames:v', '1', '-q:v', '3', join(opt.out, 'sheet.jpg')]); console.log('sheet', join(opt.out, 'sheet.jpg')); }
} catch (e) { console.log('ERR', e.message); code = 1; }
const seen = new Map(); for (const l of logs) seen.set(l, (seen.get(l) || 0) + 1); for (const [l, n] of [...seen].slice(0, 6)) console.log((n > 1 ? `[x${n}] ` : '') + l.slice(0, 700));
await fetch(`${base}/json/close/${t.id}`).catch(() => { }); process.exit(code);
