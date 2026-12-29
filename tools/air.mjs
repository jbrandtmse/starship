// Map the air in every room (or the ones named): node tools/air.mjs [room ...]
// Writes assets/light/<room>.air.gz, which build.mjs embeds: where somebody can float when the gravity is off (src/float.js). Run it again when a room's walls or furniture change.
import { build } from 'esbuild';
import { writeFileSync, unlinkSync, mkdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
mkdirSync('.cache', { recursive: true }); const f = `.cache/air-${process.pid}.mjs`; await build({ entryPoints: ['src/bake-entry.js'], bundle: true, platform: 'node', format: 'esm', outfile: f, logLevel: 'error' }); const S = await import(process.cwd() + '/' + f); unlinkSync(f);
const want = process.argv.slice(2), OUT = new Set(['planet', 'holo1', 'holo2', 'holo3', 'holo4', 'holo5', 'holo6', 'ways', 'shaft' /* the ladder: nobody floats there */]), list = S.ids().filter(i => !OUT.has(i) && (!want.length || want.includes(i))); let sum = 0, bad = 0;
for (const id of list) { const t = Date.now(); try { const a = S.air(id), z = gzipSync(Buffer.concat([Buffer.from(JSON.stringify(a.head).padEnd(96)), a.bits]), { level: 9 }); writeFileSync(`assets/light/${id}.air.gz`, z); sum += z.length; console.log(id.padEnd(13), a.head.n.join('x').padEnd(13), `${(a.head.s * 100).toFixed(1)} cm`, `${a.open.toFixed(0)} m3`.padStart(8), `${(z.length / 1024).toFixed(1)} KB`.padStart(9), a.leak ? `LEAK ${a.leak}` : '', `${Date.now() - t} ms`); } catch (e) { bad = 1; console.log(id, 'FAILED', e.stack?.slice(0, 600)); } }
console.log('all', (sum / 1024).toFixed(0), 'KB'); process.exit(bad);
