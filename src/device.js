// Which machine are we on, and how much of the ship can it carry?
export const NODE = typeof window === 'undefined';
export const QS = new URLSearchParams(NODE ? '' : location.search);
const mm = q => !NODE && matchMedia(q).matches;
// an iPad calls itself a Mac, so ask how many fingers it can feel
export const touch = !NODE && (mm('(hover:none) and (pointer:coarse)') || (navigator.maxTouchPoints > 1 && /iP(hone|ad|od)|Macintosh|Android/.test(navigator.userAgent)));
if (touch) document.documentElement.classList.add('touch');
const KEY = 'claude-running'; let crashed = false;
if (touch) try { crashed = sessionStorage.getItem(KEY) === '1' || sessionStorage.getItem('claude-lighter') === '1'; sessionStorage.setItem(KEY, '1'); addEventListener('pagehide', () => sessionStorage.removeItem(KEY)); addEventListener('pageshow', () => sessionStorage.setItem(KEY, '1')); } catch { }
export const lighter = () => { if (touch) try { sessionStorage.setItem('claude-lighter', '1'); } catch { } };
const gpu = () => { try { const g = document.createElement('canvas').getContext('webgl2'), x = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); return n; } catch { return ''; } };
export const quality = NODE ? 'high' : ['high', 'med', 'low', 'tiny'].includes(QS.get('q')) ? QS.get('q') : (touch ? (crashed ? 'tiny' : 'low') : /intel|uhd|iris|swiftshader|llvmpipe|basic render|radeon\(tm\) graphics|vega \d+ /i.test(gpu()) ? 'med' : 'high');
export const TINY = quality === 'tiny', LITE = TINY || quality === 'low';
export const CFG = {
  high: { msaa: 4, ao: .6, dpr: 2, start: 1.5, sun: 2048, key: 1536, mirror: .6, probe: 256, tex: 1024, planet: 2048, grass: 1 },
  med: { msaa: 4, ao: .5, dpr: 1.25, start: 1.1, sun: 2048, key: 1024, mirror: .4, probe: 128, tex: 1024, planet: 1536, grass: .6 },
  low: { msaa: 2, ao: .4, dpr: 1.75, start: 1.3, sun: 1024, key: 1024, mirror: 0, probe: 128, tex: 512, planet: 1024, grass: .35 },
  tiny: { msaa: 0, ao: .4, dpr: 1.1, start: .9, sun: 1024, key: 512, mirror: 0, probe: 64, tex: 256, planet: 768, grass: .2 } }[quality];
