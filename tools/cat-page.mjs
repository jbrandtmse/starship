// A page with the cat in it, before anything else in the ship knows about her: OUT=.cache/cat.html node tools/cat-page.mjs. The rest is as build.mjs --dev; test/cat.js runs in it.
import { writeFileSync, mkdirSync } from 'node:fs';
mkdirSync('.cache', { recursive: true }); writeFileSync('.cache/cat-entry.js', "import { Cat } from '../src/cat.js'; import * as rig from '../src/cat-rig.js'; import '../src/main.js'; window.__Cat = Cat; window.__rig = rig;\n");
process.env.ENTRY = '.cache/cat-entry.js'; process.env.OUT ??= '.cache/cat.html'; process.argv.push('--dev'); await import('../build.mjs');
