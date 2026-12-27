"""Draws the uniform's folds, seams and creases into the garment's own pattern pieces: normal in R and G, occlusion in B.
Everything is laid out in metres on the body, so a fold starts at the armpit or the inside of the elbow because that is where cloth is pulled."""
import numpy as np
from PIL import Image

def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def blur(Z, r):
    n = int(np.ceil(r * 3)); k = np.exp(-(np.arange(-n, n + 1) / r) ** 2 / 2); k /= k.sum()
    for ax in (0, 1): q = np.pad(Z, [(n, n) if a == ax else (0, 0) for a in (0, 1)], 'edge'); Z = sum(w * np.take(q, np.arange(i, i + Z.shape[ax]), ax) for i, w in enumerate(k))
    return Z

def raster(N, uv, tris, vals):
    """per-texel values of a mesh laid out in UV. uv in texels, vals (nv, k)"""
    out = np.zeros((N, N, vals.shape[1])); hit = np.zeros((N, N), bool); tid = np.full((N, N), -1)
    for t, f in enumerate(tris):
        a, b, c = uv[f]; x0, y0 = np.floor(np.minimum(np.minimum(a, b), c)).astype(int) - 1; x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int) + 1
        x0, y0, x1, y1 = max(0, x0), max(0, y0), min(N - 1, x1), min(N - 1, y1); X, Y = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
        d = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        if abs(d) < 1e-9: continue
        w1 = ((X - a[0]) * (c[1] - a[1]) - (Y - a[1]) * (c[0] - a[0])) / d; w2 = ((b[0] - a[0]) * (Y - a[1]) - (b[1] - a[1]) * (X - a[0])) / d; w0 = 1 - w1 - w2
        m = (w0 >= -.02) & (w1 >= -.02) & (w2 >= -.02)
        if not m.any(): continue
        v = w0[m][:, None] * vals[f[0]] + w1[m][:, None] * vals[f[1]] + w2[m][:, None] * vals[f[2]]; out[Y[m].astype(int), X[m].astype(int)] = v; hit[Y[m].astype(int), X[m].astype(int)] = True; tid[Y[m].astype(int), X[m].astype(int)] = t
    return out, hit, tid

def curve(p, n=22):  # a smooth line through a few points
    p = np.asarray(p, float)
    if len(p) == 2: p = np.array([p[0], p.mean(0), p[1]])
    t = np.linspace(0, 2, n)[:, None]; a, b, c = p[0], p[1], p[2]; return a * (t - 1) * (t - 2) / 2 - b * t * (t - 2) + c * t * (t - 1) / 2

def fold(h, A, T, pts, w, amp, wrap=None, head=.25, tail=.75, lean=.5):
    """one fold: a soft ridge along a curve with a sharper valley on one side, fattest near where it is pulled and gone at the far end"""
    q = curve(pts); best = np.full(A.shape, 1e9); sg = np.zeros(A.shape); al = np.zeros(A.shape); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
    for i in range(len(q) - 1):
        d = q[i + 1] - q[i]; l = np.hypot(*d) + 1e-9; da = A - q[i, 0]
        if wrap is not None: da = (da + wrap / 2) % wrap - wrap / 2
        dt = T - q[i, 1]; s = np.clip((da * d[0] + dt * d[1]) / l ** 2, 0, 1); ex, ey = da - s * d[0], dt - s * d[1]; r = ex * ex + ey * ey; m = r < best
        best = np.where(m, r, best); sg = np.where(m, np.sign(ex * d[1] - ey * d[0]), sg); al = np.where(m, (L[i] + s * l) / L[-1], al)
    d = np.sqrt(best) * sg; k = smooth(0, head, al) * (1 - smooth(tail * .6, 1.0, al)); ww = w * (.65 + .55 * al)
    h += amp * k * (np.exp(-(d / ww) ** 2) - .55 * np.exp(-((d - lean * 2.6 * ww) / (1.25 * ww)) ** 2))

def value_noise(P, s, rng):
    G = rng.random((24, 24, 24)); q = P * s + 11; i = np.floor(q).astype(int); f = q - i; f = f * f * (3 - 2 * f); r = 0
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): r = r + G[(i[..., 0] + a) % 24, (i[..., 1] + b) % 24, (i[..., 2] + c) % 24] * (f[..., 0] if a else 1 - f[..., 0]) * (f[..., 1] if b else 1 - f[..., 1]) * (f[..., 2] if c else 1 - f[..., 2])
    return r - .5

def tailor(P, UV, F, FT, is_shirt, J, nrm_old, ao_old, N=1024, seed=5):
    """P garment vertices in metres, UV its pattern, J joints in metres (arm, fore, hand, chest, neck, hem, knee, ankle for the left side)"""
    rng = np.random.default_rng(seed); R = lambda a, b: a + (b - a) * rng.random()
    # one vertex per corner, so each pattern piece keeps its own edge
    key = {}; tri = np.zeros_like(F); pos, tex = [], []
    for i, (f, t) in enumerate(zip(F, FT)):
        for j, (a, b) in enumerate(zip(f, t)):
            k = (int(a), round(float(UV[b][0]), 4), round(float(UV[b][1]), 4))
            if k not in key: key[k] = len(pos); pos.append(P[a]); tex.append([UV[b][0] * N, (1 - UV[b][1]) * N])
            tri[i, j] = key[k]
    pos, tex = np.array(pos), np.array(tex); par = np.arange(len(pos))
    def find(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    for f in tri: par[find(f[0])] = find(f[1]); par[find(f[1])] = find(f[2])
    isl = np.array([find(i) for i in range(len(pos))]); shirt = np.zeros(len(pos), bool)
    for k, i in key.items(): shirt[i] = is_shirt[k[0]]
    img, hit, tid = raster(N, tex, tri, np.c_[pos, isl]); X = img[..., :3]; I = np.where(hit, np.round(img[..., 3]), -1).astype(int)
    I = np.where(hit, isl[tri[np.maximum(tid, 0), 0]], -1); h = np.zeros((N, N)); seam = np.zeros((N, N)); dist = np.full((N, N), 9.)
    from collections import Counter
    ec = Counter(tuple(sorted((int(f[a]), int(f[(a + 1) % 3])))) for f in tri for a in range(3)); edges = [e for e, n in ec.items() if n == 1]; kinds = {}
    for n in np.unique(isl):
        c = pos[isl == n].mean(0); s = shirt[isl == n][0]; kinds[n] = ('sleeve' if abs(c[0]) > .2 else 'front' if c[2] > J['chest'][2] else 'back') if s else 'leg'
    print('pattern', {int(n): k for n, k in kinds.items()})
    for n, k in kinds.items():
        m = I == n; p = X[m]; sx = 1 if pos[isl == n][:, 0].mean() > 0 else -1; q = p * [sx, 1, 1] if k in ('sleeve', 'leg') else p; H = np.zeros(len(p))
        if k == 'sleeve':
            a, e, w = J['arm'], J['fore'], J['hand']; l1, l2 = np.linalg.norm(e - a), np.linalg.norm(w - e); d1, d2 = (e - a) / l1, (w - e) / l2; t1 = (q - a) @ d1; up = t1 < l1; T = np.where(up, t1, l1 + (q - e) @ d2); base = np.where(up[:, None], a + d1 * t1[:, None], e + d2 * ((q - e) @ d2)[:, None]); r = q - base
            inn = d2 - d1 * (d1 @ d2); inn /= np.linalg.norm(inn); side = np.cross(d1, inn); A = np.arctan2(r @ side, r @ inn) * .055; C = 2 * np.pi * .055; L = l1 + l2  # A = 0 runs down the inside of the elbow
            pit = np.array([-1., -.3, 0]); pit -= d1 * (pit @ d1); ap = np.arctan2(pit @ side, pit @ inn) * .055  # towards the armpit
            for s in (-1, 1):  # pulled out of the crook of the elbow, never two alike: one or two long ones that wind round the arm, the rest short
                for o, sl, ln, am in ([(-.040, -1.05, .125, .0036), (-.012, -.30, .060, .0026), (.017, .42, .085, .0034), (.046, .95, .115, .0024)] if s > 0 else [(-.052, -.70, .080, .0026), (-.020, -.85, .135, .0036), (.006, .12, .050, .0022), (.030, .80, .130, .0036)]):
                    o += R(-.005, .005); sl += R(-.12, .12); ln *= R(.9, 1.12); a0 = s * R(.004, .022); fold(H, A, T, [[a0, l1 + o * .75], [a0 + s * ln * .45, l1 + o + sl * ln * .22], [a0 + s * ln, l1 + o + sl * ln * .72]], R(.0070, .0115), am * R(.85, 1.1), C, .34, .85, R(.4, .6) * s)
            for i in range(3): s = [-1, 1, 1][i]; b = l1 + [.085, .135, .10][i]; fold(H, A, T, [[s * .10, b - .03], [s * .055, b + .012], [s * R(-.01, .02), b + R(.03, .05)]], R(.008, .011), R(.0014, .0022), C, .3, .7)
            for i, (da, dt) in enumerate([(.030, .045), (.050, .085), (.058, .130), (-.028, .050), (-.048, .092), (-.062, .140)]):  # drag lines from the armpit over the upper arm
                fold(H, A, T, [[ap + da * .12, .055 + dt * .42 + R(-.006, .006)], [ap + da * .9, .02 + dt * .55], [ap + da * 1.75 + R(-.008, .008), -.03 + dt * .62]], R(.0072, .0105), R(.0018, .0030), C, .15, .8)
            t = L - .064
            for i in range(5):  # what is left over gathers above the cuff
                c0 = R(-.17, .17); sp = R(.035, .075); fold(H, A, T, [[c0 - sp, t + R(-.006, .006)], [c0, t + R(-.010, .010)], [c0 + sp, t + R(-.008, .008)]], R(.0055, .0082), R(.0012, .0024), C, .3, .7); t -= R(.011, .024)
            H += value_noise(q, 13, rng) * .0032 + value_noise(q, 34, rng) * .0008
        elif k in ('front', 'back'):
            ax, y, hem, belt = np.abs(p[:, 0]), p[:, 1], J['hem'], J['hem'] + .062; arm = J['arm']; py = arm[1] - .115; px = arm[0] - .012; f = k == 'front'
            for s in (-1, 1):
                x = p[:, 0] * s; rs = lambda a, b: R(a, b)
                for i, (dy, ln, am) in enumerate([(.060, .060, .0020), (.018, .125, .0036), (-.030, .070, .0022), (-.098, .120, .0028)] if f else [(.085, .13, .0026), (.034, .070, .0024), (-.010, .15, .0036), (-.085, .10, .0024)]):  # from the armpit across the chest or the shoulder blade
                    dy += rs(-.014, .014); ln *= rs(.75, 1.25); fold(H, x, y, [[px + .012, py + dy * .22], [px - ln * .5, py + dy * .62 - .008], [px - ln, py + dy * 1.15 - .004]], rs(.0080, .0115), am * rs(.8, 1.15), None, .12, .85)
                yy = belt + .032
                for i in range(6 if f else 7):  # the slack that sits on the belt: longer at the sides, crooked, each its own length
                    x1 = rs(.02, .085) if i % 2 else rs(-.02, .05); tilt = rs(-.030, .030) + (.012 if f else -.014); fold(H, x, y, [[.165, yy + tilt], [(x1 + .165) * .5, yy + rs(-.007, .007)], [x1, yy - tilt * .7]], rs(.0075, .0125), rs(.0020, .0036) * (1 - .10 * i), None, .22, .8, rs(.4, .6)); yy += rs(.017, .034)
                for i in range(6):  # gathers where the belt bites
                    if rng.random() < .35: continue
                    c = .012 + i * .027 + rs(-.012, .012); fold(H, x, y, [[c, belt + .010], [c + rs(-.005, .005), belt + .030], [c + rs(-.012, .012), belt + rs(.045, .075)]], rs(.0050, .0085), rs(.0008, .0018), None, .1, .7); fold(H, x, y, [[c + .006, belt - .012], [c + .008, belt - .030], [c + rs(-.004, .014), belt - rs(.045, .062)]], rs(.0060, .0100), rs(.0008, .0018), None, .1, .8)
                fold(H, x, y, [[.085 + rs(-.01, .01), py - .03], [.098, (py + belt) / 2 + .02], [.088 + rs(-.02, .02), belt + .10]], .0155, .0022 if f else .0028, None, .3, .7); fold(H, x, y, [[.045 + rs(-.01, .01), py - .07], [.052, (py + belt) / 2], [.036, belt + .13]], .013, .0014, None, .3, .7)
                fold(H, x, y, [[.075, J['neck'][1] - .020], [.105, J['neck'][1] - .050], [.150, J['neck'][1] - .062]], .010, .0014, None, .2, .8)
            H += value_noise(p, 9, rng) * .0050 + value_noise(p, 24, rng) * .0012
        else:
            y = q[:, 1]; hip, knee, ank = J['thigh'], J['knee'], J['ankle']; c = np.where((y > knee[1])[:, None], knee + (hip - knee) * ((y - knee[1]) / (hip[1] - knee[1]))[:, None], ank + (knee - ank) * ((y - ank[1]) / (knee[1] - ank[1]))[:, None]); r = q - c; A = np.arctan2(r[:, 0], r[:, 2]) * .075; C = 2 * np.pi * .075  # A = 0 is the front crease, positive is outside
            cr = smooth(.10, .16, y) * (1 - smooth(hip[1] - .10, hip[1] + .0, y)); H += cr * (.0019 * np.exp(-np.abs(A) / .0060) + .0016 * np.exp(-(C / 2 - np.abs(A)) / .0060))  # pressed front and back
            for s in (-1, 1):
                for i, o in enumerate([-.062, -.012, .040]): ln = R(.05, .12); b = C / 2 * s - s * R(.004, .03); o += R(-.012, .012); fold(H, A, y, [[b, knee[1] + o * .8], [b - s * ln * .55, knee[1] + o + R(-.008, .008)], [b - s * ln, knee[1] + o * 1.5]], R(.0085, .0130), R(.0016, .0030), C, .3, .8)
                fold(H, A, y, [[s * .02, hip[1] + .02], [s * .05, hip[1] - .035], [s * .10, hip[1] - .06]], .012, .0022, None, .2, .8)
            yy = .105
            for i in range(5): c0 = R(-.2, .2); sp = R(.05, .10); fold(H, A, y, [[c0 - sp, yy + R(-.012, .012)], [c0, yy + R(-.014, .010)], [c0 + sp, yy + R(-.012, .012)]], R(.0085, .0125), R(.0022, .0042), C, .3, .7, R(-.6, .6)); yy += R(.016, .030)
            H += value_noise(q, 11, rng) * .0036
        h[m] = H; e = [x for x in edges if isl[x[0]] == n]; Yy, Xx = np.nonzero(m); D = np.full(len(p), 9.); sc = np.median([np.linalg.norm(pos[a] - pos[b]) / max(np.linalg.norm(tex[a] - tex[b]), 1e-6) for a, b in e])
        for a, b in e:
            u, v = tex[a], tex[b]; d = v - u; L2 = d @ d + 1e-9; s = np.clip(((Xx + .5 - u[0]) * d[0] + (Yy + .5 - u[1]) * d[1]) / L2, 0, 1); D = np.minimum(D, np.hypot(Xx + .5 - u[0] - s * d[0], Yy + .5 - u[1] - s * d[1]) * sc)
        dist[m] = D
    # metres per texel, along each axis of the picture
    def grad(Z): gx = np.zeros_like(Z); gy = np.zeros_like(Z); gx[:, 1:-1] = Z[:, 2:] - Z[:, :-2]; gy[1:-1] = Z[2:] - Z[:-2]; return gx / 2, gy / 2
    pad = X.copy(); M = hit.copy()
    def spread(Z, M, n=10):  # carry the edge of each piece outwards so nothing bleeds in
        Z = Z.copy(); M = M.copy()
        for _ in range(n):
            s = np.zeros_like(Z); c = np.zeros(M.shape)
            for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)): m = np.roll(M, (dy, dx), (0, 1)); s += np.roll(Z, (dy, dx), (0, 1)) * (m[..., None] if Z.ndim == 3 else m); c += m
            w = ~M & (c > 0); Z[w] = s[w] / (c[w][:, None] if Z.ndim == 3 else c[w]); M |= w
        return Z
    XX = spread(X, hit, 3); sx = np.stack([grad(XX[..., k])[0] for k in range(3)], -1); sy = np.stack([grad(XX[..., k])[1] for k in range(3)], -1); mx, my = np.linalg.norm(sx, axis=-1), np.linalg.norm(sy, axis=-1); good = hit & (mx > 2e-4) & (my > 2e-4) & (mx < .006) & (my < .006); mx = np.where(good, mx, np.median(mx[good])); my = np.where(good, my, np.median(my[good]))
    mx, my = blur(mx, 3), blur(my, 3)
    # a sewn edge: a narrow gutter, a puffed lip and a line of topstitching
    lip = -.0016 * np.exp(-(dist / .0012) ** 2) + .0007 * np.exp(-((dist - .0042) / .0026) ** 2) - .00035 * np.exp(-((dist - .0075) / .0008) ** 2)
    hs = spread(h, hit, 14); hs = blur(hs, .8); ls = spread(np.where(hit, lip, 0), hit, 14); gx, gy = grad(hs + ls); nx, ny = -gx / mx, gy / my  # the picture's y runs down, v runs up
    legs = np.isin(I, [n for n, k in kinds.items() if k == 'leg']); o = nrm_old.astype(float) / 127.5 - 1; keep = blur(legs.astype(float), 2) * .75; nx += o[..., 0] * keep; ny += o[..., 1] * keep
    l = np.sqrt(nx * nx + ny * ny + 1); nx, ny = nx / l, ny / l
    cav = blur(hs, 7) - hs; cav2 = blur(hs, 18) - hs; occ = 1 - np.clip(cav * 95, -.10, .42) - np.clip(cav2 * 45, -.05, .25); occ *= 1 - .60 * np.exp(-(np.where(hit, dist, 9) / .0013) ** 2); occ *= 1 - .16 * np.exp(-((np.where(hit, dist, 9) - .0075) / .0008) ** 2)
    old = ao_old.astype(float) / 255; occ = np.clip(occ * (.35 + .65 * old), 0, 1); occ = spread(np.where(hit, occ, 0), hit, 14)
    out = np.stack([nx * 127.5 + 127.5, ny * 127.5 + 127.5, occ * 255], -1).clip(0, 255).astype(np.uint8); return Image.fromarray(out, 'RGB'), {int(n): k for n, k in kinds.items()}, (h, hit)
