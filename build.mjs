import { build, context, transformSync } from 'esbuild';
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
// one self-contained file: the code, plus people, motion and light maps as base64. What is seen first comes first: words, a picture, and a bar that moves with every piece of the rest (src/door.js)
const out = 'uss-claude.html', dev = process.argv.includes('--dev'), b64 = f => readFileSync(f).toString('base64'), PIECE = 262144;
const files = () => { const d = []; for (const dir of ['assets/people', 'assets/light', 'assets/cat', 'assets/paws']) if (existsSync(dir)) for (const f of readdirSync(dir).sort()) if (/\.(webp|gz|paw)$/.test(f)) d.push([f, b64(`${dir}/${f}`)]); return d; };
/* small files share a script, large ones are cut: on a slow line something arrives every half second */
const pieces = () => { const L = []; let now = '', n = 0; const end = () => { if (now) L.push(`<script>${now}</script>`); now = ''; n = 0; }; for (const [f, t] of files()) for (let i = 0; i < t.length; i += PIECE) { const q = t.slice(i, i + PIECE); if (n && n + q.length > PIECE) end(); now += `__d(${JSON.stringify(f)},"${q}");`; n += q.length; } end(); return L; };
const wrap = { name: 'wrap', setup(b) { b.onEnd(r => { if (r.errors.length) return; const js = '\n' + r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'); if (!/\.ready\s*=\s*(true|!0)/.test(js)) { console.error('stopped: main.js looks half-saved or cut short (nothing sets W.ready)'); process.exitCode = 1; return; }
  const L = pieces(), data = L.join('\n'), zip = t => gzipSync(t, { level: dev ? 1 : 6 }).length, a = zip(data), c = zip(js), chars = L.reduce((n, l) => n + l.length, 0), door = transformSync(readFileSync('src/door.js', 'utf8'), { minify: !dev, target: 'es2022', define: { __SIZE__: JSON.stringify([a, c, +(a / chars).toFixed(4)]) } }).code.replace(/<\/script/gi, '<\\/script');
  const put = { DATA: data, APP: js, DOOR: door, TALL: 'data:image/webp;base64,' + b64('assets/share/still-tall.webp'), WIDE: 'data:image/webp;base64,' + b64('assets/share/still-wide.webp'), ICON: 'data:image/svg+xml;base64,' + b64('assets/share/icon.svg') };
  const html = readFileSync('src/index.src.html', 'utf8').split(/\/\*(DATA|APP|DOOR|TALL|WIDE|ICON)\*\//).map((t, i) => i % 2 ? put[t] : t).join(''), o = process.env.OUT || out; writeFileSync(o, html); console.log(o, (html.length / 1048576).toFixed(2) + ' MB'); }); } };
const o = { entryPoints: [process.env.ENTRY || 'src/main.js'], bundle: true, minify: !dev, format: 'iife', target: 'es2022', write: false, plugins: [wrap], legalComments: 'none' };
if (process.argv.includes('--watch')) { const c = await context(o); await c.watch(); } else await build(o);
