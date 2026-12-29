// What is remembered between visits: one small record in the browser, shared by everybody who has something to remember. Nothing in it says who the visitor is, and it never leaves their machine.
//   W.store.get('kept')            what was put there, or undefined
//   W.store.set('kept', value)     anything JSON can hold. Written at once
// With ?debug nothing is read or written, unless &save is there too, so that tests always start from the beginning.
import { QS } from './device.js';
const KEY = 'uss-claude', keep = !QS.has('debug') || QS.has('save');
export const store = () => { let o = {}; if (keep) try { o = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { } if (typeof o !== 'object' || Array.isArray(o)) o = {}; const write = () => { if (keep) try { localStorage.setItem(KEY, JSON.stringify({ ...o, v: 1 })); } catch { } }; return { get: k => o[k], set: (k, v) => { if (v === undefined) delete o[k]; else o[k] = v; write(); }, put: q => { Object.assign(o, q); write(); } }; };
