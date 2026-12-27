#!/usr/bin/env python3
"""Turns MakeHuman's CC0 base mesh, targets, clothes, skins and hair into one compact binary the page can load.
usage: build_people.py <assets dir> <out dir>      (needs numpy and pillow)
assets dir holds the unpacked makehuman source tree (x_mh), system assets (x_sys) and hair pack (x_hair01)."""
import sys, os, glob, json, gzip, struct
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cast import CAST, SKINS, HAIR, OWN
from tailor import tailor
import barber
A, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
MH = glob.glob(A + '/x_mh/makehuman-*/makehuman/data')[0] + '/'; SYS = A + '/x_sys/'; T = MH + 'targets/'
S = .1  # decimetres to metres

def obj(path):
    v, vt, f, ft, g, cur = [], [], [], [], [], ''
    for l in open(path, errors='ignore'):
        p = l.split()
        if not p: continue
        if p[0] == 'v': v.append([float(a) for a in p[1:4]])
        elif p[0] == 'vt': vt.append([float(a) for a in p[1:3]])
        elif p[0] == 'g': cur = p[1] if len(p) > 1 else ''
        elif p[0] == 'f':
            c = [q.split('/') for q in p[1:]]; vi = [int(q[0]) - 1 for q in c]; ti = [int(q[1]) - 1 if len(q) > 1 and q[1] else 0 for q in c]
            for k in range(1, len(vi) - 1): f.append([vi[0], vi[k], vi[k + 1]]); ft.append([ti[0], ti[k], ti[k + 1]]); g.append(cur)
    return np.array(v), np.array(vt if vt else [[0, 0]]), np.array(f), np.array(ft), np.array(g)
BV, BVT, BF, BFT, BG = obj(MH + '3dobjs/base.obj'); NV = len(BV)

_t = {}
def target(rel):
    if rel not in _t:
        d = np.zeros((NV, 3)); p = T + rel + '.target'
        if not os.path.exists(p): raise SystemExit('missing target ' + p)
        for l in open(p):
            if l[0] == '#' or not l.strip(): continue
            a = l.split(); d[int(a[0])] = [float(x) for x in a[1:4]]
        _t[rel] = d
    return _t[rel]
tri = lambda x: {'min': max(0, 1 - 2 * x), 'average': 1 - abs(2 * x - 1), 'max': max(0, 2 * x - 1)}
def tall(V): return float(V[HB][:, 1].max() - V[HB][:, 1].min()) * S
HB = np.unique(BF[BG == 'body'])
def shape(c):
    lo, hi = .0, 1.
    for _ in range(9):
        m = (lo + hi) / 2; V = shape1({**c, 'h': m})
        if tall(V) < c['H'] - .02: lo = m
        else: hi = m
    return V
def shape1(c):
    v = BV.copy(); old = np.clip((c['a'] - 25) / 65, 0, 1); ages = {'young': 1 - old, 'old': old}; gen = {'female': 1 - c['g'], 'male': c['g']}
    for gn, gw in gen.items():
        for an, aw in ages.items():
            if gw * aw < 1e-3: continue
            for rn, rw in zip(('african', 'asian', 'caucasian'), c['r']):
                if rw > 0: v += target(f'macrodetails/{rn}-{gn}-{an}') * (rw * gw * aw)
            for mn, mw in tri(c['m']).items():
                for wn, ww in tri(c['w']).items():
                    k = gw * aw * mw * ww
                    if k < 1e-3: continue
                    v += target(f'macrodetails/universal-{gn}-{an}-{mn}muscle-{wn}weight') * k
                    h = tri(c['h']); v += sum(target(f'macrodetails/height/{gn}-{an}-{mn}muscle-{wn}weight-{q}height') * (k * h[q]) for q in ('min', 'max') if h[q] > 0) if h['min'] + h['max'] > 0 else 0
                    v += target(f'macrodetails/proportions/{gn}-{an}-{mn}muscle-{wn}weight-idealproportions') * (k * .55)
    for n, w in c['d'].items(): v += target(n) * w
    return v

def mhclo(path):
    r = dict(verts=[], scale=[None] * 3, dele=set(), obj=None); mode = None
    for l in open(path, errors='ignore'):
        p = l.split()
        if not p or p[0][0] == '#': continue
        if p[0] == 'obj_file': r['obj'] = os.path.join(os.path.dirname(path), p[1])
        elif p[0] in ('x_scale', 'y_scale', 'z_scale'): r['scale']['xyz'.index(p[0][0])] = (int(p[1]), int(p[2]), float(p[3]))
        elif p[0] == 'verts': mode = 'v'
        elif p[0] == 'delete_verts': mode = 'd'
        elif mode == 'v' and p[0].lstrip('-').isdigit():
            if len(p) == 1: r['verts'].append((int(p[0]), int(p[0]), int(p[0]), 1, 0, 0, 0, 0, 0))
            elif len(p) >= 9: r['verts'].append(tuple(int(a) for a in p[:3]) + tuple(float(a) for a in p[3:9]))
        elif mode == 'd' and p[0].isdigit():
            i = 0
            while i < len(p):
                if i + 2 < len(p) and p[i + 1] == '-': r['dele'].update(range(int(p[i]), int(p[i + 2]) + 1)); i += 3
                else: r['dele'].add(int(p[i])); i += 1
        elif p[0] in ('weights', 'vertexboneweights_file'): mode = None
    a = np.array(r['verts']); r['i'] = a[:, :3].astype(int); r['w'] = a[:, 3:6]; r['d'] = a[:, 6:9]; return r
def fit(m, V, linear=False):
    p = (V[m['i']] * m['w'][..., None]).sum(1)
    if linear: return p
    s = np.array([abs(V[q[0]][k] - V[q[1]][k]) / q[2] if q else 1 for k, q in enumerate(m['scale'])]); return p + m['d'] * s

# ---- rig: 163 bones down to the ones that matter
R = json.load(open(MH + 'rigs/default.mhskel')); W = json.load(open(MH + 'rigs/default_weights.mhw'))['weights']
BONES = [('hips', None, 'root'), ('spine1', 'hips', 'spine05'), ('spine2', 'spine1', 'spine03'), ('chest', 'spine2', 'spine02'), ('neck', 'chest', 'neck01'), ('head', 'neck', 'head'), ('jaw', 'head', 'jaw')]
for s in 'LR':
    BONES += [('clav' + s, 'chest', f'clavicle.{s}'), ('arm' + s, 'clav' + s, f'upperarm01.{s}'), ('fore' + s, 'arm' + s, f'lowerarm01.{s}'), ('twist' + s, 'fore' + s, f'lowerarm02.{s}'), ('hand' + s, 'twist' + s, f'wrist.{s}')]
    for f in range(1, 6):
        for j in range(1, 4): BONES.append((f'f{f}{j}{s}', f'hand{s}' if j == 1 else f'f{f}{j-1}{s}', f'finger{f}-{j}.{s}'))
    BONES += [('thigh' + s, 'hips', f'upperleg01.{s}'), ('shin' + s, 'thigh' + s, f'lowerleg01.{s}'), ('foot' + s, 'shin' + s, f'foot.{s}'), ('toe' + s, 'foot' + s, f'toe2-1.{s}')]
BI = {b[0]: i for i, b in enumerate(BONES)}; src2 = {b[2]: b[0] for b in BONES}
def owner(b):
    while b not in src2: b = R['bones'][b]['parent']
    return BI[src2[b]]
VW = np.zeros((NV, len(BONES)))
for b, l in W.items():
    o = owner(b); a = np.array(l); np.add.at(VW[:, o], a[:, 0].astype(int), a[:, 1])
VW /= np.maximum(VW.sum(1, keepdims=True), 1e-9)
joint = lambda n, V: V[R['joints'][n]].mean(0)
def rig(V):
    h = [joint(R['bones'][b[2]]['head'], V) for b in BONES]; t = [joint(R['bones'][b[2]]['tail'], V) for b in BONES]
    for s in 'LR':
        t[BI['arm' + s]] = h[BI['fore' + s]]; t[BI['fore' + s]] = h[BI['hand' + s]]; t[BI['thigh' + s]] = h[BI['shin' + s]]; t[BI['shin' + s]] = h[BI['foot' + s]]
    t[BI['hips']] = h[BI['spine1']]; t[BI['spine1']] = h[BI['spine2']]; t[BI['spine2']] = h[BI['chest']]; t[BI['chest']] = h[BI['neck']]; t[BI['neck']] = h[BI['head']]
    return np.array(h), np.array(t)

# ---- which parts of the body show
headB = [BI[b] for b in ('head', 'jaw', 'neck')]; handB = [i for i, b in enumerate(BONES) if b[0].startswith(('hand', 'f1', 'f2', 'f3', 'f4', 'f5'))]
hw, ha = VW[:, headB].sum(1), VW[:, handB].sum(1); isb = BG == 'body'
keep = isb & ((hw[BF].min(1) > .02) | (ha[BF].min(1) > .02))
HR, HA = (.626, .165, 1., .875), (.350, .785, .778, 1.)  # u0, v0(top), u1, v1 in the 2048 skin
AW, AH = 1200, 1456; HW, HH = 762, 1454; AX = 768; AS = (AW - AX) / ((HA[3] - HA[1]))
def atlas_uv(uv):
    u, v = uv[..., 0], 1 - uv[..., 1]; o = np.full(uv.shape, 0.); inh = (u > HR[0]) & (v > HR[1]) & (v < HR[3]); ina = (u > HA[0]) & (u < HA[2]) & (v > HA[1])
    hx = (u - HR[0]) / (HR[2] - HR[0]) * HW; hy = (v - HR[1]) / (HR[3] - HR[1]) * HH; ax = AX + (v - HA[1]) * AS; ay = (u - HA[0]) * AS
    x = np.where(inh, hx, np.where(ina, ax, 1180)); y = np.where(inh, hy, np.where(ina, ay, 1430)); o[..., 0] = x / AW; o[..., 1] = 1 - y / AH; return o, inh, ina
class Part:  # welds (position, uv) pairs, remembers which source vertex each came from
    def __init__(s): s.src, s.uv, s.idx, s.map = [], [], [], {}
    def add(s, F, FT, VT, off=0):
        for f, t in zip(F, FT):
            for a, b in zip(f, t):
                k = (int(a) + off, round(float(VT[b][0]), 5), round(float(VT[b][1]), 5))
                if k not in s.map: s.map[k] = len(s.src); s.src.append(k[0]); s.uv.append(k[1:])
                s.idx.append(s.map[k])
skinUV, inh, ina = atlas_uv(BVT)
sk = Part(); sel = keep.copy(); cen = BVT[BFT].mean(1); _, fh, fa = atlas_uv(cen); wet = sel & ~fh & ~fa
sk.add(BF[sel & ~wet], BFT[sel & ~wet], skinUV); wetuv = np.tile([[1180 / AW, 1 - 1430 / AH]], (len(BVT), 1)); _n = np.arange(NV)
def _r(a):
    while _n[a] != a: _n[a] = _n[_n[a]]; a = _n[a]
    return a
for f in BF[wet]:
    for q in f[1:]: _n[_r(f[0])] = _r(q)
_root = np.array([_r(f[0]) for f in BF[wet]]); _tops = {_root[i] for i in np.where(BV[BF[wet]].mean(1)[:, 1] < 6.0)[0]}; low = np.zeros(len(BF), bool); low[np.where(wet)[0]] = [r in _tops for r in _root]; print('neck faces', int(low.sum()), 'inside the mouth and nose', int((wet & ~low).sum()))  # everything joined to the lower neck is neck, however high it reaches under the jaw; the rest is lining
sk.add(BF[wet & ~low], BFT[wet & ~low], wetuv); sk.add(BF[wet & low], BFT[wet & low], np.tile([[1180 / AW, 1 - 1370 / AH]], (len(BVT), 1)));  # the mouth, and the lower neck, which people.js paints as skin down to an undershirt
# teeth: the front of MakeHuman's own set, as extra source vertices that ride on the base mesh like a garment does
TD = SYS + 'teeth/teeth_base/'; TM = mhclo(TD + 'teeth_base.mhclo'); tv, tvt, tf, tft, _ = obj(TM['obj']); _im = np.asarray(Image.open(TD + 'teeth.png').convert('RGB').resize((512, 512))).astype(int); _p = fit(TM, BV); _c = _p[tf].mean(1); _uv = tvt[tft].mean(1)
_px = _im[np.clip((1 - _uv[:, 1]) * 512, 0, 511).astype(int), np.clip(_uv[:, 0] * 512, 0, 511).astype(int)]; _n = np.cross(_p[tf[:, 1]] - _p[tf[:, 0]], _p[tf[:, 2]] - _p[tf[:, 0]]); _n /= np.linalg.norm(_n, axis=1, keepdims=True) + 1e-9; _o = np.c_[_c[:, 0], np.zeros(len(_c)), _c[:, 2] - .75]; _o /= np.linalg.norm(_o, axis=1, keepdims=True)
front = (_px[:, 1] > _px[:, 0] * .72) & (((_n * _o).sum(1) > -.30) | (np.abs(_n[:, 1]) > .45))  # whole teeth, right round to the back ones: a wide smile must not run out of them
sk.add(tf[front] + NV, tft[front], np.tile([[1180 / AW, 1 - 1400 / AH]], (len(tvt), 1))); print('teeth tris', int(front.sum()))
_up = (VW[TM['i']] * TM['w'][..., None]).sum(1)[:, BI['jaw']] < .5; TM['d'][_up, 1] -= .036; TM['d'][~_up, 1] -= (.034 + .085 * np.clip((1.42 - _p[:, 2]) / .34, 0, 1))[~_up]  # the upper row shows a little under the lip, the lower row sits deeper, and sinks towards the back so it never stands up like a set of false ones
more = lambda V: np.r_[V, fit(TM, V)]
print('skin verts', len(sk.src), 'tris', len(sk.idx) // 3)

def smooth(P, F):
    n = np.zeros_like(P); a, b, c = P[F[:, 0]], P[F[:, 1]], P[F[:, 2]]; fn = np.cross(b - a, c - a)
    for k in range(3): np.add.at(n, F[:, k], fn)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
def cw(m): w = (VW[m['i']] * m['w'][..., None]).sum(1); w = np.maximum(w, 0); return w / np.maximum(w.sum(1, keepdims=True), 1e-9)
def top4(w):
    i = np.argsort(-w, 1)[:, :4]; q = np.take_along_axis(w, i, 1); q /= q.sum(1, keepdims=True); b = np.round(q * 255).astype(int); b[:, 0] += 255 - b.sum(1); return i.astype(np.uint8), b.astype(np.uint8)

# ---- clothes: shirt and trousers from one fitted CC0 garment, black boots, and a standing collar of our own
G = mhclo(SYS + 'clothes/male_casualsuit02/male_casualsuit02.mhclo'); GV, GVT, GF, GFT, _ = obj(G['obj']); B = mhclo(SYS + 'clothes/shoes03/shoes03.mhclo'); SV, SVT, SF, SFT, _ = obj(B['obj'])
par = list(range(len(GV)))
def find(a):
    while par[a] != a: par[a] = par[par[a]]; a = par[a]
    return a
for f in GF: par[find(f[0])] = find(f[1]); par[find(f[1])] = find(f[2])
comp = np.array([find(i) for i in range(len(GV))]); names, cnt = np.unique(comp, return_counts=True)
base_g = fit(G, BV); print('garment parts', [(int(c), base_g[comp == n][:, 1].min().round(2), base_g[comp == n][:, 1].max().round(2)) for n, c in zip(names, cnt)])
big = sorted(zip(cnt, names), reverse=True)[:6]; shirt = max(big, key=lambda q: base_g[comp == q[1]][:, 1].max())[1]
is_shirt = np.array([base_g[comp == c][:, 1].max() > 3 for c in comp])
# neckline: boundary edges of the shirt near the neck
from collections import Counter
ec = Counter(tuple(sorted((int(f[a]), int(f[(a + 1) % 3])))) for f in GF for a in range(3)); bd = [e for e, n in ec.items() if n == 1]
adj = {}
for a, b in bd: adj.setdefault(a, []).append(b); adj.setdefault(b, []).append(a)
seen, loops = set(), []
for s in adj:
    if s in seen: continue
    L, q = [s], s; seen.add(s)
    while True:
        n = [x for x in adj[q] if x not in seen]
        if not n: break
        q = n[0]; seen.add(q); L.append(q)
    loops.append(L)
neck = max((l for l in loops if len(l) > 10), key=lambda l: base_g[l][:, 1].mean()); print('neck loop', len(neck), base_g[neck].mean(0).round(2), 'loops', sorted(len(l) for l in loops))
NC, ROWS = 56, 7
def ring(P, Vb):  # collar rows, front (z+) first, following this neck
    L = P[neck]; c = L.mean(0); ang = np.arctan2(L[:, 0] - c[0], L[:, 2] - c[2]); o = np.argsort(ang); ang, L = ang[o], L[o]; th = np.linspace(-np.pi, np.pi, NC, endpoint=False)
    base = np.stack([np.interp(th, np.r_[ang - 2 * np.pi, ang, ang + 2 * np.pi], np.r_[L[:, k], L[:, k], L[:, k]]) for k in range(3)], 1)
    hj, nj = joint(R['bones']['head']['head'], Vb), joint(R['bones']['neck01']['head'], Vb); ax = (hj - nj) / np.linalg.norm(hj - nj); ax = ax * .75 + np.array([0, 1, 0]) * .25; ax /= np.linalg.norm(ax)
    N = Vb[np.unique(BF[isb & (VW[:, BI['neck']][BF].max(1) > .15)])]; out = []
    def skin_r(cn, t):  # neck radius in this direction, at this height
        d = N - cn; h = d @ ax; q = d - h[:, None] * ax; r = np.linalg.norm(q, axis=1); a = np.arctan2(q[:, 0], q[:, 2]); w = np.exp(-((h / .22) ** 2)) * np.exp(-((np.angle(np.exp(1j * (a - t))) / .22) ** 2)); return (w * r).sum() / max(w.sum(), 1e-6)
    hgt = .40
    prof = [(-.10, .10, 0), (.0, .125, 0), (.5, .10, 0), (.94, .085, 0), (1.0, .055, 0), (.93, .03, 1), (.1, .03, 1)]
    for hf, off, _ in prof:
        row = []
        for i, t in enumerate(th):
            b = base[i]; cl = nj + ax * ((b - nj) @ ax); k = np.exp(-((np.angle(np.exp(1j * (t - .10))) / .10) ** 2)); h = hgt * (1 - .10 * np.cos(t)) * (1 - .55 * k * max(0, hf))
            cn = cl + ax * h * hf; d = np.array([np.sin(t), 0, np.cos(t)]); d -= ax * (d @ ax); d /= np.linalg.norm(d); r1 = skin_r(cn, t) + off; r0 = np.linalg.norm((b - cl) - ax * ((b - cl) @ ax)) + .02; s = np.clip(hf, 0, 1) ** .55
            row.append(cn + d * (r0 * (1 - s) + r1 * s if hf <= .94 or off > .05 else r1))
        out.append(row)
    return np.array(out)
cl = Part(); cl.add(GF, GFT, GVT); nG = len(GV); cl.add(SF, SFT, np.zeros_like(SVT) + .5, nG); nS = nG + len(SV)
colF = [];
for r in range(ROWS - 1):
    for i in range(NC): a, b = nS + r * NC + i, nS + r * NC + (i + 1) % NC; c, d = a + NC, b + NC; colF += [[a, b, d], [a, d, c]]
colF = np.array(colF); cl.add(colF, np.zeros_like(colF), np.array([[.5, .5]]))
clF = np.array([cl.src[i] for i in cl.idx]).reshape(-1, 3); print('cloth verts', len(cl.src), 'tris', len(cl.idx) // 3)
part = np.r_[np.where(is_shirt, 0, 1), np.full(len(SV), 2), np.full(NC * ROWS, 3)].astype(np.uint8)
Bw = cw(B); colW = np.zeros((NC * ROWS, len(BONES)))
for r in range(ROWS): k = [.0, .12, .4, .62, .66, .62, .2][r]; colW[r * NC:(r + 1) * NC, BI['neck']] = k; colW[r * NC:(r + 1) * NC, BI['chest']] = 1 - k
clW = np.r_[cw(G), Bw, colW]

# the pattern pieces: sleeves are their own part, so their edge is the real seam
_u = np.array(cl.uv); _par = np.arange(len(cl.src))
def _f(a):
    while _par[a] != a: _par[a] = _par[_par[a]]; a = _par[a]
    return a
for f in np.array(cl.idx).reshape(-1, 3): _par[_f(f[0])] = _f(f[1]); _par[_f(f[1])] = _f(f[2])
_isl = np.array([_f(i) for i in range(len(cl.src))]); cpart = part[cl.src].copy(); _bp = base_g[np.minimum(cl.src, nG - 1)]
for n in np.unique(_isl[cpart == 0]):
    if abs(_bp[_isl == n][:, 0].mean()) > 2: cpart[_isl == n] = 5
# ---- one average person: folds, hairlines, beards and occlusion are worked out once, on them
AVG = dict(g=.5, a=38, m=.58, w=.5, H=1.76, r=(.34, .33, .33), d={}); V0 = shape(AVG); V0[:, 1] -= fit(B, V0)[:, 1].min(); G0 = fit(G, V0); J0 = lambda n: joint(R['bones'][n]['head'], V0) * S
E0 = np.mean([V0[np.unique(BF[BG == f'helper-{s}-eye'])].mean(0) for s in 'lr'], 0) * S
hsel = isb & (hw[BF].min(1) > .02); _, _fh, _ = atlas_uv(cen); hsel &= _fh; _huv = np.c_[(BVT[:, 0] - HR[0]) / (HR[2] - HR[0]), (1 - BVT[:, 1] - HR[1]) / (HR[3] - HR[1])]
darks = [Image.open(glob.glob(SYS + 'skins/' + p + '/*.png')[0]).convert('RGB') for p in ('young_african_male', 'middleage_african_male')]; darks = [d.crop([int(HR[0] * d.width), int(HR[1] * d.width), int(HR[2] * d.width), int(HR[3] * d.width)]) for d in darks]
HEAD = barber.Head(V0 * S, BF[hsel], _huv, BFT[hsel], HW, HH, darks, E0); print('scalp', float(HEAD.scalp[HEAD.full[2]].mean()))

# ---- lashes, brows, hair: alpha cards
def cards(path):
    m = mhclo(path); v, vt, f, ft, _ = obj(m['obj']); p = Part(); p.add(f, ft, vt); return dict(m=m, p=p, w=cw(m))
LASH = cards(SYS + 'eyelashes/eyelashes02/eyelashes02.mhclo'); BROW = {i: cards(SYS + f'eyebrows/eyebrow{i:03d}/eyebrow{i:03d}.mhclo') for i in sorted({c['brow'] or 1 for c in CAST})}
HP = {n: glob.glob((SYS + f'hair/{n}' if p == 'sys' else A + '/' + p) + '/*.mhclo')[0] for n, (p, _) in HAIR.items()}; HC = {n: cards(p) for n, p in HP.items()}
def own(P, UV, F):  # hair of our own making, tied to the head the same way
    i, w, d = barber.pin(HEAD, P); p = Part(); p.src = list(range(len(P))); p.uv = [tuple(x) for x in UV]; p.idx = F.ravel().tolist(); m = dict(i=i, w=w, d=d / S, scale=[(a, b, abs(V0[a][k] - V0[b][k])) for k, (a, b) in enumerate([(5399, 11998), (791, 881), (962, 5320)])]); return dict(m=m, p=p, w=cw(m))
def tied(cap, keep, extra):  # part of somebody's CC0 cut, with a knot of our own coiled on to it
    h = HC[cap]; m = h['m']; P = fit(m, V0) * S; F = np.array(h['p'].idx).reshape(-1, 3); sr = np.array(h['p'].src); par = np.arange(len(P))
    def fd(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    for f in sr[F]: par[fd(f[0])] = fd(f[1]); par[fd(f[1])] = fd(f[2])
    root = np.array([fd(i) for i in range(len(P))]); ok = np.zeros(len(P), bool)
    for r in np.unique(root): ok[root == r] = keep(P[root == r] - E0)
    F = F[ok[sr[F]].all(1)]; used = np.unique(sr[F]); cor = np.unique(F); re_v = -np.ones(len(P), int); re_v[used] = np.arange(len(used)); re_c = -np.ones(len(sr), int); re_c[cor] = np.arange(len(cor))
    kp, ku, kf = extra; i, w, d = barber.pin(HEAD, kp); q = Part(); q.src = list(re_v[sr[cor]]) + list(np.arange(len(kp)) + len(used)); q.uv = [h['p'].uv[c] for c in cor] + [tuple(x) for x in ku]; q.idx = list(re_c[F].ravel()) + list((kf + len(cor)).ravel()); mm = dict(i=np.r_[m['i'][used], i], w=np.r_[m['w'][used], w], d=np.r_[m['d'][used], d / S], scale=m['scale']); return dict(m=mm, p=q, w=cw(mm))
for n in OWN:
    if n == 'bun': HC[n] = tied('ponytail01', lambda q: q[:, 1].min() > -.12, barber.coil(E0 + [0, .046, -.162], np.array([0, .42, -1.]), .040, .0125, 2.6, .95, (.473, .507, .16, .42)))
    if n == 'chignon': HC[n] = tied('braid01', lambda q: q[:, 1].max() > .03, barber.coil(E0 + [.004, -.066, -.172], np.array([0, -.22, -1.]), .042, .0130, 2.5, .72, (.48, .90, .865, .925), True))
    if n == 'crop': P, UV, F, lift, _ = barber.crop(HEAD); HC[n] = own(P, UV, F); HC[n]['fade'] = lift
    if n == 'rows': HC[n] = own(*barber.rows(HEAD)); HC[n]['fade'] = np.ones(len(HC[n]['p'].src))
print('hair verts', {n: len(h['p'].src) for n, h in HC.items()})

# ---- expressions, as moves of the source vertices
X = T.replace(MH, '') ; ex = lambda n: target('expression/units/caucasian/' + n)
EXP = [('blink', ex('eye-left-closure') + ex('eye-right-closure')), ('smile', ex('mouth-corner-puller') * .9 + ex('eye-left-slit') * .18 + ex('eye-right-slit') * .18), ('open', ex('mouth-open')), ('up', ex('eyebrows-left-up') + ex('eyebrows-right-up')), ('down', ex('eyebrows-left-down') * .8 + ex('eyebrows-right-down') * .8), ('oo', ex('mouth-pursing') * .8)]

# the colour of each skin at the cheek, so eyes, scalps and beards can be matched to it
def tone(p): im = Image.open(glob.glob(SYS + 'skins/' + p)[0]).convert('RGB'); N = im.width; q = np.asarray(im.crop([int(.86 * N), int(.44 * N), int(.90 * N), int(.47 * N)])).astype(float).reshape(-1, 3) / 255; return (np.median(q, 0) ** 2.2).round(4).tolist()
def tone2(p): im = Image.open(glob.glob(SYS + 'skins/' + p)[0]).convert('RGB').crop([int(HR[0] * 2048), int(HR[1] * 2048), int(HR[2] * 2048), int(HR[3] * 2048)]).resize((HW, HH)); X, _, M = HEAD.full; f = X - E0; m = M & (HEAD.scalp < .05); m &= f[..., 1] < np.percentile(f[..., 1][m], 9); return (np.median((np.asarray(im)[m] / 255.) ** 2.2, 0)).round(4).tolist()
TONE = {k: tone(p) for k, p in SKINS.items()}; NECK = {k: tone2(p) for k, p in SKINS.items()}

# ---- pack
blob, head = bytearray(), dict(bones=[[b[0], BI[b[1]] if b[1] else -1] for b in BONES], exp=[e[0] for e in EXP], arr={}, cast=[], tone=TONE, neck=NECK, pics={n: p for n, (_, p) in HAIR.items()} | OWN)
def put(name, a):
    while len(blob) % 4: blob.append(0)
    head['arr'][name] = [len(blob), {'u1': 'Uint8Array', 'i1': 'Int8Array', 'u2': 'Uint16Array', 'i2': 'Int16Array', 'f4': 'Float32Array'}[a.dtype.str[1:]], int(a.size)]; blob.extend(a.tobytes())
def oct8(n): n = n / np.maximum(np.abs(n).sum(1, keepdims=True), 1e-9); q = n[:, :2].copy(); m = n[:, 2] < 0; q[m] = (1 - np.abs(n[m][:, 1::-1])) * np.where(n[m][:, :2] >= 0, 1, -1); return np.round(q * 127).astype(np.int8)
def static(name, p, w): u, inv = np.unique(p.src, return_inverse=True); put(name + '.src', inv.astype(np.uint16)); i, b = top4(w[p.src]); put(name + '.i', np.array(p.idx, np.uint16)); put(name + '.uv', np.round(np.clip(np.array(p.uv), 0, 1) * 65535).astype(np.uint16)); put(name + '.bi', i); put(name + '.bw', b)
def delta(a): return np.round(a * S * 20000).clip(-32767, 32767).astype(np.int16)  # 0.05 mm steps
_pend = {}
def shared(name, P): c, k = name.split('.'); _pend.setdefault(k if k in ('skin', 'cloth', 'lash', 'ties') else f'{k}:{len(P)}', {})[c] = np.round(P * S * 20000 - [0, 20000, 0]).astype(np.int32)  # heights are stored from 1 m so they fit in 16 bits
def flush():  # everyone is stored as the difference from the average of their group, low and high bytes apart, which squeezes well
    d3 = lambda q: np.diff(q, axis=0, prepend=np.zeros((1, 3), int))
    def planes(name, d): u = ((d.T.ravel() + 32768) & 65535).astype(np.uint16); put(name, np.r_[(u & 255).astype(np.uint8), (u >> 8).astype(np.uint8)])
    for k, g in _pend.items():
        m = np.round(np.mean(list(g.values()), 0)).astype(np.int32); planes('mean.' + k, d3(m)); kk = k.split(':')[0]
        for c, q in g.items(): planes(f'{c}.{kk}', d3(q - m)); head.setdefault('grp', {})[f'{c}.{kk}'] = 'mean.' + k
static('skin', sk, np.r_[VW, cw(TM)]); static('cloth', cl, clW); put('cloth.part', cpart); static('lash', LASH['p'], LASH['w'])
for i, b in BROW.items(): static(f'brow{i}', b['p'], b['w'])
# hair is stored once per style, tied to the skin; the page fits it to whichever head wears it
skat = {v: i for i, v in reversed(list(enumerate(sk.src)))}; need = sorted({int(v) for h in HC.values() for v in np.r_[h['m']['i'].ravel(), [q[k] for q in h['m']['scale'] for k in (0, 1)]]} - set(skat)); ref = {**skat, **{v: len(sk.src) + i for i, v in enumerate(need)}}; print('hair ties outside the skin', len(need)); head['fit'] = {}
_alpha = {}
def opaque(n):  # dense points on the parts of a style that are not see-through, on the average head
    h = HC[n]; P = fit(h['m'], V0) * S; p = h['p']; F = np.array(p.idx).reshape(-1, 3); C = P[p.src]; pts, f, r = barber.dense(C, F, .0030)
    if OWN.get(n) == n: return pts, P  # all our own: nothing in it is see-through
    if n not in _alpha: q = HP[OWN.get(n, n)]; d = texture(q); _alpha[n] = np.asarray(Image.open(d).convert('RGBA').resize((512, 512)))[..., 3]
    U = np.array(p.uv); u = U[F[f, 0]] + (U[F[f, 1]] - U[F[f, 0]]) * r[:, :1] + (U[F[f, 2]] - U[F[f, 0]]) * r[:, 1:]; u = u % 1; return pts[_alpha[n][np.clip(((1 - u[:, 1]) * 512).astype(int), 0, 511), np.clip((u[:, 0] * 512).astype(int), 0, 511)] > 110], P
def texture(p): m = p.replace('.mhclo', '.mhmat'); d = [l.split()[1] for l in open(m if os.path.exists(m) else glob.glob(os.path.dirname(p) + '/*.mhmat')[0], errors='ignore') if l.startswith('diffuseTexture')][0]; return os.path.join(os.path.dirname(p), os.path.basename(d))
OP = [(n, *opaque(n)) for n in HC]; COV, FADE, GRID = barber.cover(HEAD, OP); head['cover'] = dict(order=[o[0] for o in OP], grid=list(GRID))
for n, h in HC.items():
    static('hair_' + n, h['p'], h['w']); m = h['m']; put(f'hair_{n}.r', np.array([ref[int(v)] for v in m['i'].T.ravel()], np.uint16)); w = m['w'] / m['w'].sum(1, keepdims=True); put(f'hair_{n}.w', np.round(w[:, :2].T.ravel() * 8192).clip(-32767, 32767).astype(np.int16)); put(f'hair_{n}.d', np.round(m['d'].T.ravel() * 20000).clip(-32767, 32767).astype(np.int16)); f = h.get('fade', FADE[n]); u = np.unique(h['p'].src); put(f'hair_{n}.f', np.round(f[u] * 100).clip(0, 255).astype(np.uint8)); head['fit'][n] = dict(s=[[ref[a], ref[b], d] for a, b, d in m['scale']], n=len(f), tile=23 if n == 'crop' else 1)
    assert len(u) == len(f), n
# what can be seen of the sky from each point, in the pose the clothes were cut for
_P = np.r_[V0, fit(TM, V0)] * S; _C = np.r_[G0, fit(B, V0), ring(G0, V0).reshape(-1, 3)] * S; _F = np.array([sk.src[i] for i in sk.idx]).reshape(-1, 3); _S = np.r_[barber.dense(_P, _F)[0], barber.dense(_C, clF)[0]]
put('skin.ao', np.round(barber.shade(_P, barber.normals(_P, _F), _S)[sk.src] * 255).astype(np.uint8)); put('cloth.ao', np.round(barber.shade(_C, barber.normals(_C, clF), _S)[cl.src] * 255).astype(np.uint8))
allF = np.array([sk.src[i] for i in sk.idx]).reshape(-1, 3)
for n, d in EXP:
    q = np.r_[d, fit(TM, d, True)][sk.src]; nz = np.where(np.abs(q).max(1) > 1e-3)[0]; put(f'exp.{n}.i', nz.astype(np.uint16)); put(f'exp.{n}.d', delta(q[nz])); put(f'explash.{n}', delta(fit(LASH['m'], d, True)[LASH['p'].src]))
    for i, b in BROW.items(): put(f'expbrow{i}.{n}', delta(fit(b['m'], d, True)[b['p'].src]))
bodyF = BF[isb]; browcount = 0
for c in CAST:
    V = shape(c); foot = fit(B, V)[:, 1].min(); V[:, 1] -= foot; n = c['id']; shared(f'{n}.skin', more(V)[sk.src])
    gp = fit(G, V); sp = fit(B, V); col = ring(gp, V).reshape(-1, 3); P = np.r_[gp, sp, col]; shared(f'{n}.cloth', P[cl.src])
    for k, m in (('lash', LASH), ('brow', BROW[c['brow'] or 1])): shared(f'{n}.{k}', fit(m['m'], V)[m['p'].src])
    shared(f'{n}.ties', V[need])
    hd, tl = rig(V); put(f'{n}.bones', np.c_[hd, tl].astype(np.float32) * np.float32(S)); eyes = []
    for s in 'lr': e = V[np.unique(BF[BG == f'helper-{s}-eye'])]; lo, hi = e.min(0), e.max(0); eyes.append([*((lo + hi) / 2 * S).round(5).tolist(), round(float((hi - lo).max() / 2 * S), 5)])
    hem = gp[is_shirt][:, 1].min(); body = V[np.unique(bodyF)]
    head['cast'].append(dict(id=n, hair=c['hair'], hc=c['hc'], grey=c.get('grey', 0), beard=c.get('beard', 0), brow=c['brow'] or 1, bald_brow=not c['brow'], alien=c.get('alien', 0), eye=c['eye'], skin=c['skin'], tint=c['tint'], g=c['g'], age=c['a'], eyes=eyes, height=round(float(body[:, 1].max() * S), 3), hem=round(float(hem * S), 3)))
    print(n, 'height', round(float(body[:, 1].max() * S), 2))
flush(); hj = json.dumps(head, separators=(',', ':')).encode(); hj += b' ' * (-len(hj) % 4); raw = struct.pack('<I', len(hj)) + hj + bytes(blob); z = gzip.compress(raw, 9, mtime=0)
open(OUT + '/people.bin.gz', 'wb').write(z); print('people', len(raw), '->', len(z))

# ---- pictures
def webp(im, name, q): im.save(f'{OUT}/{name}.webp', quality=q, method=6); print(name, os.path.getsize(f'{OUT}/{name}.webp'))
if '--no-tex' not in sys.argv:
    for k, p in SKINS.items():
        im = Image.open(glob.glob(SYS + 'skins/' + p)[0]).convert('RGB'); N = im.width; out = Image.new('RGB', (AW, AH), im.getpixel((int(.8 * N), int(.5 * N))))
        out.paste(im.crop([int(HR[0] * N), int(HR[1] * N), int(HR[2] * N), int(HR[3] * N)]).resize((HW, HH), Image.LANCZOS), (0, 0))
        hd = im.crop([int(HA[0] * N), int(HA[1] * N), int(HA[2] * N), int(HA[3] * N)]); hd = hd.transpose(Image.Transpose.TRANSPOSE).resize((AW - AX, round((HA[2] - HA[0]) * AS)), Image.LANCZOS); out.paste(hd, (AX, 0))
        out.paste((92, 26, 24), (1160, 1415, 1200, 1456)); out.paste((214, 205, 188), (1160, 1385, 1200, 1414)); out.paste((38, 36, 38), (1160, 1355, 1200, 1384)); webp(out, 'skin_' + k, 80)
    nm, ao = (np.asarray(Image.open(SYS + f'clothes/male_casualsuit02/male_casualsuit02_{q}.png').convert(t).resize((1024, 1024), Image.LANCZOS)) for q, t in (('normal', 'RGB'), ('ao', 'L')))
    webp(tailor(G0 * S, GVT, GF, GFT, is_shirt, dict(arm=J0('upperarm01.L'), fore=J0('lowerarm01.L'), hand=J0('wrist.L'), chest=J0('spine02'), neck=J0('neck01'), hem=G0[is_shirt][:, 1].min() * S, thigh=J0('upperleg01.L'), knee=J0('lowerleg01.L'), ankle=J0('foot.L')), nm, ao)[0], 'cloth', 90)
    webp(barber.face(HEAD), 'face', 72); webp(COV, 'cover', 88)
    def hairpic(im, n, size): im = im.resize(size, Image.LANCZOS); im.save(f'{OUT}/hair_{n}.webp', quality=74, alpha_quality=80, method=6); print('hair', n, os.path.getsize(f'{OUT}/hair_{n}.webp'))
    if 'crop' in OWN: hairpic(barber.curls(), 'crop', (256, 256))
    if 'rows' in OWN: hairpic(barber.strands(), 'rows', (256, 256))
    for n, (_, pic) in HAIR.items():
        if pic != n: continue
        im = Image.open(texture(HP[n])).convert('RGBA').resize((768, 768), Image.LANCZOS); a = np.asarray(im).astype(float); al = a[..., 3] / 255; lum = a[..., :3] @ [.3, .59, .11]; m = (lum * al).sum() / max(al.sum(), 1); soft = dict(afro01=.45, short02=.55, short01=.75, braid01=.5).get(n, 1); lum = np.clip((lum / m) ** soft * (90 if n == 'afro01' else 122), 0, 255); w = al ** 2 + 1e-4; near = barber.blur(lum * w, 3) / barber.blur(w, 3); lum = np.where(al > .6, lum, near)  # the thin edge of a lock takes the colour of the lock, not of the paper it was painted on
        hairpic(Image.fromarray(np.stack([lum, lum, lum, a[..., 3]], -1).astype(np.uint8), 'RGBA'), n, (512, 512) if n == 'afro01' else (768, 768))
    im = Image.new('L', (1024, 512), 0)
    for j, (k, b) in enumerate([('lash', 'eyelashes/eyelashes02')] + [(i, f'eyebrows/eyebrow{i:03d}') for i in range(1, 12)]  ):  # a brow's number is its slot; the picture holds eleven
        a = Image.open(glob.glob(SYS + b + '/*.png')[0]).convert('RGBA').split()[3].resize((256, 170), Image.LANCZOS); im.paste(a, ((j % 4) * 256, (j // 4) * 170))
    im.save(f'{OUT}/brows.webp', quality=80); head['browslots'] = list(BROW)
    print('brow slots', ['lash'] + list(BROW))
