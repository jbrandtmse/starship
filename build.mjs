import { build, context } from 'esbuild';
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
// one self-contained file: the code, plus people, motion and light maps as base64
const out = 'uss-claude.html', b64 = f => readFileSync(f).toString('base64');
const data = () => { const d = {}; for (const dir of ['assets/people', 'assets/light', 'assets/cat', 'assets/paws']) if (existsSync(dir)) for (const f of readdirSync(dir).sort()) if (/\.(webp|gz|paw)$/.test(f)) d[f] = b64(`${dir}/${f}`); return JSON.stringify(d); };
const wrap = { name: 'wrap', setup(b) { b.onEnd(r => { if (r.errors.length) return; const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'); if (!/\.ready\s*=\s*(true|!0)/.test(js)) { console.error('stopped: main.js looks half-saved or cut short (nothing sets W.ready)'); process.exitCode = 1; return; } const html = readFileSync('src/index.src.html', 'utf8').split('/*DATA*/').join(data()).split('/*APP*/').join('\n' + js); const o = process.env.OUT || out; writeFileSync(o, html); console.log(o, (html.length / 1048576).toFixed(2) + ' MB'); }); } };
const o = { entryPoints: [process.env.ENTRY || 'src/main.js'], bundle: true, minify: !process.argv.includes('--dev'), format: 'iife', target: 'es2022', write: false, plugins: [wrap], legalComments: 'none' };
if (process.argv.includes('--watch')) { const c = await context(o); await c.watch(); } else await build(o);
