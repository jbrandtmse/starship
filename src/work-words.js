// What is said about the jobs, put together for life-memory.js. Nothing but text comes in here.
import * as a from './work-galley-words.js';
import * as b from './work-engine-words.js';
import * as c from './work-sick-words.js';
import * as d from './work-beam-words.js';
export const WORK_EVENTS = Object.assign({}, a.EVENTS, b.EVENTS, c.EVENTS, d.EVENTS);
export const WORK_CREW = [a, b, c, d].map(m => m.CREW.trim()).filter(Boolean).map(t => '\n' + t).join('') + '\n';
