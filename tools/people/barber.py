"""Hair of our own (cropped shells, cornrows, a coiled bun), and what the shaders need to know about every style:
where it hugs the scalp (so the skin under it can be tinted and the edge can thin out), and a beard that grows along the jaw."""
import numpy as np
from PIL import Image, ImageDraw
from tailor import blur, smooth, raster

def normals(P, F):
    n = np.zeros_like(P); a, b, c = P[F[:, 0]], P[F[:, 1]], P[F[:, 2]]; fn = np.cross(b - a, c - a)
    for k in range(3): np.add.at(n, F[:, k], fn)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)

class Head:
    """the average head, and its map: position, normal and scalp for each texel of the head's half of the skin picture"""
    def __init__(s, V, F, uv, FT, W, H, dark, E):
        s.V, s.F, s.E = V, F, E; s.N = normals(V, F); key, pos, nor, tex, tri = {}, [], [], [], np.zeros_like(F)
        for i, (f, t) in enumerate(zip(F, FT)):
            for j, (a, b) in enumerate(zip(f, t)):
                k = (int(a), int(b))
                if k not in key: key[k] = len(pos); pos.append(V[a]); nor.append(s.N[a]); tex.append(uv[b])
                tri[i, j] = key[k]
        s.pos, s.nor, s.tex, s.tri = np.array(pos), np.array(nor), np.array(tex), tri; s.W, s.H = W, H; s.full = s.map(W, H)
        # the scalp is where the dark-haired skins are painted with hair: it has a real hairline with stray hairs in it
        X, Nn, M = s.full; lum = np.mean([np.asarray(d.resize((W, H), Image.LANCZOS)).astype(float) @ [.3, .59, .11] for d in dark], 0); f = (X - E)
        face = np.median(lum[M & (np.abs(f[..., 0]) < .03) & (np.abs(f[..., 1]) < .05) & (f[..., 2] > 0)]); lo = np.percentile(lum[M & (f[..., 1] > .06) & (f[..., 2] < -.04)], 40); m = np.clip((face * .82 - lum) / (face * .82 - lo), 0, 1)
        ok = smooth(-.028, .000, f[..., 1] - np.where(f[..., 2] < -.075, -.095, 0) * smooth(-.075, -.105, f[..., 2])) ; ear = np.exp(-(((np.abs(f[..., 0]) - .080) / .016) ** 2 + ((f[..., 1] + .018) / .026) ** 2 + ((f[..., 2] + .085) / .020) ** 2) * 1.2); brow = (f[..., 2] > -.012) & (f[..., 1] < .052)
        s.scalp = np.where(M & ~brow, m * ok * (1 - np.clip(ear * 1.4, 0, 1)), 0)
    def map(s, W, H):
        def lay(t): return t * [W, H]
        out, hit, _ = raster(max(W, H), lay(s.tex), s.tri, np.c_[s.pos, s.nor]); out, hit = out[:H, :W], hit[:H, :W]; return out[..., :3], out[..., 3:], hit
    def at(s, img, uv): h, w = img.shape[:2]; return img[np.clip((uv[:, 1] * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * w).astype(int), 0, w - 1)]

def pin(H, P):
    """ties free points to the head: three vertices, weights and an offset, exactly as a MakeHuman garment is tied"""
    c = H.V[H.F].mean(1); I = np.zeros((len(P), 3), int); W = np.zeros((len(P), 3)); D = np.zeros((len(P), 3))
    for i, p in enumerate(P):
        f = H.F[np.argmin(((c - p) ** 2).sum(1))]; a, b, q = H.V[f]; n = np.cross(b - a, q - a); A = n @ n; r = p - a; w2 = np.cross(b - a, r) @ n / A; w1 = np.cross(r, q - a) @ n / A; w = np.clip([1 - w1 - w2, w1, w2], 0, 1); w /= w.sum(); I[i], W[i] = f, w; D[i] = p - w @ H.V[f]
    return I, W, D

def crop(H, height=.0085, layers=6, tile=23):
    """close-cropped hair: thin shells over the scalp, each keeping only the taller strands, tapering out at the hairline"""
    k = {}; sc = np.zeros(len(H.V)); n = np.zeros(len(H.V))
    M = H.full[2].astype(float); m = np.where(M > 0, blur(H.scalp, 5) / np.maximum(blur(M, 5), .1), 0); m = np.where(M > 0, m, blur(m, 3) / np.maximum(blur(M, 3), .02))
    v = H.at(m, H.tex); vid = np.zeros(len(H.pos), int)
    for i, (f, t) in enumerate(zip(H.F, H.tri)): vid[t] = f
    np.add.at(sc, vid, v); np.add.at(n, vid, 1); sc /= np.maximum(n, 1); keep = (sc[H.F] > .10).any(1); F, T = H.F[keep], H.tri[keep]; used = np.unique(T); re = -np.ones(len(H.pos), int); re[used] = np.arange(len(used)); P, UV, L, tri = [], [], [], []; o = H.V[H.F].mean((0, 1)) * [0, 1, 1]; o[1] = H.E[1] + .015; o[2] = H.E[2] - .085; r = H.pos - o; wrap = np.c_[np.arctan2(r[:, 1], r[:, 2]) * .092, np.arcsin(np.clip(r[:, 0] / np.linalg.norm(r, axis=1), -1, 1)) * .092] / .024 + 10  # wound round the ears, so it is even everywhere hair is seen
    wrap[wrap[:, 0] < 10 - np.pi * .4 * .092 / .024, 0] += 2 * np.pi * .092 / .024
    for q in range(layers):
        l = (q + .35) / layers; s = sc[vid[used]]; g = smooth(.10, .80, s); P.append(H.V[vid[used]] + H.N[vid[used]] * (height * l * (.25 + .75 * g))[:, None] + H.N[vid[used]] * .0006); UV.append(wrap[used])
        need = np.clip(.10 + .80 * l + (1 - g) * 1.15, .05, 2); L.append(.32 / need * (s > .03)); tri.append(re[T] + q * len(used))
    return np.concatenate(P), np.concatenate(UV) / tile, np.concatenate(tri), np.concatenate(L), np.concatenate([vid[used]] * layers)

def walk(H, start, step, n, steer):
    """a line over the scalp: moves along the surface, always kept just on it"""
    out = [start]; d = None; p = start
    for i in range(n):
        j = np.argmin(((H.V[H.F].mean(1) - p) ** 2).sum(1)); nn = H.N[H.F[j]].mean(0); nn /= np.linalg.norm(nn); d = steer(p, i / n); d = d - nn * (d @ nn); d /= np.linalg.norm(d); p = p + d * step; j = np.argmin(((H.V[H.F].mean(1) - p) ** 2).sum(1)); a = H.V[H.F[j]].mean(0); nn = H.N[H.F[j]].mean(0); nn /= np.linalg.norm(nn); p = p - nn * ((p - a) @ nn); out.append(p)
    return np.array(out)

def tube(path, up, rx, ry, sides=7, twist=0, braid=0, pitch=.011, u0=0, taper=(1, 1)):
    """a rope along a path, optionally bulging like three woven strands. Texture runs along it"""
    n = len(path); t = np.gradient(path, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]; P, UV, tri = [], [], []
    for i in range(n):
        b = np.cross(t[i], up[i]); b /= np.linalg.norm(b) + 1e-9; w = np.cross(b, t[i]); k = taper[0] + (taper[1] - taper[0]) * i / (n - 1); k *= smooth(-.02, .05, i / (n - 1)) * .5 + .5
        for s in range(sides + 1):
            a = 2 * np.pi * s / sides; ph = L[i] / pitch * 2 * np.pi; g = 1 + braid * (np.sin(ph + (1 if np.cos(a) > 0 else -1) * np.pi / 2) * .9 * abs(np.cos(a)) - .3 * abs(np.cos(a)) * 0) ; P.append(path[i] + b * np.cos(a) * rx * k * g + w * np.sin(a) * ry * k * (1 + .25 * braid * np.sin(ph * 2))); UV.append([u0 + s / sides * .22 + twist * L[i], L[i] * 4.5 % 100])
        if i:
            for s in range(sides): a, b2 = (i - 1) * (sides + 1) + s, i * (sides + 1) + s; tri += [[a, b2 + 1, b2], [a, a + 1, b2 + 1]]
    return np.array(P), np.array(UV), np.array(tri)

def merge(parts):
    P, U, T, n = [], [], [], 0
    for p, u, t in parts: P.append(p); U.append(u); T.append(t + n); n += len(p)
    return np.concatenate(P), np.concatenate(U), np.concatenate(T)

def rows(H, count=27):
    """cornrows from all round the hairline, drawn up into a knot high at the back"""
    E = H.E; X, Nn, M = H.full; s = blur(H.scalp, 4) / np.maximum(blur(M.astype(float), 4), .2); mid = E + [0, .015, -.085]; ax = np.array([0, .42, -1.]); ax /= np.linalg.norm(ax); j = np.argmax(np.where(M, (X - mid) @ ax - np.linalg.norm(np.cross(X - mid, ax), axis=-1), -9)); C = X.reshape(-1, 3)[j]; u = np.array([1., 0, 0]); v = np.cross(ax, u); f = X - C; ang = np.arctan2(f @ v, f @ u); far = np.linalg.norm(f, axis=-1); parts = []; cen = H.V[H.F].mean(1); fn = np.cross(H.V[H.F[:, 1]] - H.V[H.F[:, 0]], H.V[H.F[:, 2]] - H.V[H.F[:, 0]]); fn /= np.linalg.norm(fn, axis=1, keepdims=True) + 1e-12
    for r in range(count):
        a = (r + .5) / count * 2 * np.pi - np.pi; m = M & (np.abs(np.angle(np.exp(1j * (ang - a)))) < .035) & (s > .50)
        if not m.any(): continue
        st = X[m][np.argmax(far[m])]; n = max(10, int(np.linalg.norm(st - C) / .0055)); line = st + (C - st) * np.linspace(0, .93, n)[:, None]; path = []
        for p in line:  # press the straight line onto the head
            d = p - mid; d /= np.linalg.norm(d); w = cen - mid; k = np.argmax((w @ d) / np.linalg.norm(w, axis=1)); t = ((cen[k] - mid) @ fn[k]) / (d @ fn[k]); path.append(mid + d * t)
        path = np.array(path); path[1:-1] = (path[:-2] + path[1:-1] * 2 + path[2:]) / 4; up = path - mid; up /= np.linalg.norm(up, axis=1, keepdims=True); parts.append(tube(path + up * .0016, up, .0082, .0056, 7, 0, .30, .0125, .1 + .07 * r, (1, .42)))
    parts.append(coil(C + ax * .004, ax, .027, .0088, 2.7)); return merge(parts)

def coil(c, ax, R, r, turns, squash=.75, box=None, turned=False):
    """a rope of hair wound on itself: a knot at the back of the head. box: the part of a picture (u0, u1, v0, v1) its strands are taken from; turned: they run across that picture, not up it"""
    ax = ax / np.linalg.norm(ax); u = np.cross(ax, [0, 1, 0]); u /= np.linalg.norm(u); v = np.cross(u, ax); n = int(turns * 22); t = np.linspace(0, 1, n); a = t * turns * 2 * np.pi; rad = R * (1 - .78 * t); h = R * squash * np.sqrt(np.clip(1 - (rad / R) ** 2, 0, 1)) + .002; path = c + np.outer(np.cos(a) * rad, u) + np.outer(np.sin(a) * rad, v) + np.outer(h, ax); out = path - (c - ax * .012); out /= np.linalg.norm(out, axis=1, keepdims=True); sides = 9; P, UV, T = tube(path, out, r * 1.25, r, sides, .6, 0, .02, .3)
    if box:
        s = np.tile(np.arange(sides + 1) / sides, n); L = np.repeat(np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))], sides + 1); z = L * 3.2 + s * .35; z = np.abs((z % 2) - 1); w = np.abs(((s * 2) % 2) - 1); a, l = (z, w) if turned else (w, z); UV = np.c_[box[0] + (box[1] - box[0]) * a, box[2] + (box[3] - box[2]) * l]
    return P, UV, T

def curls(N=256, seed=3):
    """tiny coils, for cropped hair: height in alpha, light in the colour"""
    g = np.random.default_rng(seed); A = np.zeros((N, N)); yy, xx = np.mgrid[0:N, 0:N] + .5
    for i in range(1500):
        c = g.random(2) * N; r = g.uniform(3.2, 6.2); h = g.uniform(.35, 1.); x0, y0 = int(c[0] - r - 1), int(c[1] - r - 1); w = int(2 * r + 3); X = np.arange(x0, x0 + w); Y = np.arange(y0, y0 + w); d = np.hypot(X[None] + .5 - c[0], Y[:, None] + .5 - c[1]) / r; z = h * np.clip(1 - d ** 2, 0, 1) ** .6 * (.82 + .18 * np.cos(d * 9 + i)); ix = np.ix_(Y % N, X % N); A[ix] = np.maximum(A[ix], z)
    L = np.clip(60 + 150 * A, 0, 255); return Image.fromarray(np.stack([L, L, L, np.clip(A, 0, 1) * 255], -1).astype(np.uint8), 'RGBA')

def strands(N=256, seed=4):
    """plain combed hair for ropes and braids: runs along v"""
    g = np.random.default_rng(seed); L = np.zeros((N, N)); x = np.arange(N) + .5
    for s, a in ((3, .5), (7, .3), (17, .2)): q = g.random(N // s + 1); c = np.r_[q, q[:1]]; L += a * np.interp(x / N * len(q), np.arange(len(c)), c)[None]
    L = L * (.86 + .14 * np.sin(np.arange(N)[:, None] / N * 4 * np.pi)); L = np.clip(60 + 170 * (L - L.min()) / (L.max() - L.min()), 0, 255); return Image.fromarray(np.stack([L, L, L, np.full_like(L, 255)], -1).astype(np.uint8), 'RGBA')

def cover(H, hairs, tw=128, th=244, cols=8, near=.055):
    """one small map per style: how deep inside the haired part of the scalp each point lies, .5 at the edge, 3 cm from black to white"""
    X, Nn, M = H.map(tw, th); sc = np.asarray(Image.fromarray((H.scalp * 255).astype(np.uint8)).resize((tw, th), Image.BOX)).astype(float) / 255; rowsn = -(-len(hairs) // cols); out = np.zeros((rowsn * th, cols * tw), np.uint8); fades = {}; P = X[M]; Q = Nn[M]; vox = .004; lo = H.V.min(0) - .1; dim = np.ceil((H.V.max(0) + .1 - lo) / vox).astype(int)
    for k, (name, pts, verts) in enumerate(hairs.items()) if isinstance(hairs, dict) else enumerate(hairs):
        G = np.zeros(dim, bool); i = ((pts - lo) / vox).astype(int); ok = ((i >= 0) & (i < dim)).all(1); G[tuple(i[ok].T)] = True; c = np.zeros(len(P), bool)
        for h in np.arange(-.002, near, .003):
            q = ((P + Q * h - lo) / vox).astype(int); ok = ((q >= 0) & (q < dim)).all(1); c[ok] |= G[tuple(q[ok].T)]
        im = np.zeros((th, tw)); im[M] = c; w = blur(M.astype(float), 1.6); im = blur(im, 1.6) / np.maximum(w, 1e-3) > .5; im &= M
        # holes in the middle of a hairstyle (over the ears, where locks part) are not its edge: only what can be reached from the face or the neck is bare
        bare = M & ~im; go = bare & ((np.abs(X[..., 0]) < .03) & (X[..., 1] < H.E[1] - .02) | (X[..., 1] < H.E[1] - .125)); n = -1
        while go.sum() != n:
            n = go.sum(); g2 = go.copy()
            for d in ((0, 1), (0, -1), (1, 0), (-1, 0)): g2 |= np.roll(go, d, (0, 1))
            go = g2 & bare
        im = M & ~go; c = im[M]
        def edge(c):  # signed distance to the edge of a patch, in metres
            if not c.any(): return np.full(len(P), -.015)
            im = np.zeros((th, tw), bool); im[M] = c; nb = np.zeros_like(im)
            for d in ((0, 1), (0, -1), (1, 0), (-1, 0)): r = np.roll(im, d, (0, 1)); mr = np.roll(M, d, (0, 1)); nb |= (r != im) & mr & M
            B = X[nb & im]; sd = np.full(len(P), .015) if not len(B) else np.sqrt(((P[:, None] - B[None]) ** 2).sum(-1)).min(1); return np.where(c, sd, -sd)
        sd = edge(c & (sc[M] > .10)); own = edge(c) + .04 * (1 - smooth(.04, .16, (blur(sc, 3) / np.maximum(blur(M.astype(float), 3), .15))[M]))  # locks that hang over a cheek keep the edge they were cut with
        im = np.zeros((th, tw)); im[M] = np.clip(sd / .03 + .5, 0, 1); a = im.copy(); m = M.copy()
        for _ in range(6):
            s = np.zeros_like(a); n = np.zeros_like(a)
            for d in ((0, 1), (0, -1), (1, 0), (-1, 0)): r = np.roll(m, d, (0, 1)); s += np.roll(a, d, (0, 1)) * r; n += r
            g = ~m & (n > 0); a[g] = s[g] / n[g]; m |= g
        out[(k // cols) * th:(k // cols + 1) * th, (k % cols) * tw:(k % cols + 1) * tw] = (a * 255).round()
        # and for each point of the hair, how far in from that edge it is (metres, from -.015 to .025). The shader cuts it there, so a coarse mesh still gets a fine edge
        f = np.ones(len(verts))
        for j in range(0, len(verts), 512): d = ((verts[j:j + 512, None] - P[None]) ** 2).sum(-1); m = d.min(1, keepdims=True); w = np.exp(-(d - m) / (2 * .0035 ** 2)); q = (w * own[None]).sum(1) / w.sum(1); hgt = np.sqrt(m[:, 0]); f[j:j + 512] = (np.clip(q + np.maximum(0, hgt - .020) * 2.5, -.015, .025) + .015) / .040
        fades[name] = f
    return Image.fromarray(out, 'L'), fades, (cols, rowsn)

def face(H, seed=9):
    """R: where a beard grows and how thickly. G: single hairs, laid the way they grow. B: the scalp"""
    X, Nn, M = H.full; f = X - H.E; x, y, z = np.abs(f[..., 0]), f[..., 1], f[..., 2]; g = np.random.default_rng(seed); nz = np.zeros((H.H, H.W))
    for s, a in ((40, .5), (18, .3), (8, .2)): q = g.random((H.H // s + 2, H.W // s + 2)); nz += a * np.asarray(Image.fromarray((q * 255).astype(np.uint8)).resize((H.W, H.H), Image.BICUBIC)).astype(float) / 255
    w = (nz - .5) * .012
    top = np.interp(x, [0, .018, .030, .042, .052, .060, .068, .076], [-.092, -.074, -.066, -.058, -.046, -.028, -.006, .012]) + w  # the cheek line: down from the sideburn, round to the corner of the mouth
    cheek = smooth(.011, -.012, y - top); under = smooth(-.158, -.116, y + np.maximum(0, -z - .020) * .30 + w); back = smooth(-.088, -.066, z + w * .8); jaw = cheek * under * back
    mo = smooth(-.0455, -.0525, y + x * .16 + w * .3) * smooth(.036, .024, x + w * .5) * smooth(.004, .014, z) * smooth(-.078, -.066, y) * (.55 + .45 * smooth(.001, .006, x)); lips = smooth(.80, 1.12, np.hypot(x / .0265, (y + .0665) / np.where(y > -.0665, .0085, .0105))); ch = smooth(.030, .020, x) * smooth(-.076, -.084, y) * under * smooth(-.03, -.005, z); soul = 1 - .55 * np.exp(-((x - .013) / .006) ** 2 - ((y + .083) / .006) ** 2)
    R = np.clip(np.maximum.reduce([jaw, mo, ch]) * lips * soul, 0, 1) * M
    # hairs: short strokes along the direction the skin map says is downwards, swept back along the jaw
    d = np.stack([np.sign(f[..., 0]) * .30 * smooth(.02, .05, x) + np.sign(f[..., 0]) * .9 * (y > -.075) * (x < .03), -np.ones_like(x), -.35 * smooth(.03, .06, x)], -1); d /= np.linalg.norm(d, axis=-1, keepdims=True); gx = np.zeros_like(X); gy = np.zeros_like(X); gx[:, 1:-1] = (X[:, 2:] - X[:, :-2]) / 2; gy[1:-1] = (X[2:] - X[:-2]) / 2
    im = Image.new('L', (H.W, H.H), 0); dr = ImageDraw.Draw(im); ys, xs = np.nonzero((R > .02) | (blur(R, 6) > .02)); order = g.permutation(len(ys))[:26000]; n = 0
    for j in order:
        a, b = ys[j], xs[j]; u, v = gx[a, b], gy[a, b]; uu, vv, uv = u @ u, v @ v, u @ v; det = uu * vv - uv * uv
        if det < 1e-16 or uu > 4e-6 or vv > 4e-6: continue
        t = d[a, b] + g.normal(0, .22, 3); du, dv = u @ t, v @ t; px, py = (du * vv - dv * uv) / det, (dv * uu - du * uv) / det; L = g.uniform(.0028, .0060); k = L; c = int(g.uniform(70, 255)); dr.line([(b, a), (b + px * k * .5 + g.normal(0, .4), a + py * k * .5), (b + px * k, a + py * k)], fill=c, width=1); n += 1
    print('beard hairs', n); return Image.merge('RGB', (Image.fromarray((R * 255).astype(np.uint8)), im, Image.fromarray((np.clip(H.scalp, 0, 1) * 255).astype(np.uint8))))

def shade(P, N, S, rays=160, cell=.006, eps=.011, seed=2):
    """how much sky each point sees, by looking at the figure from many sides. S: dense points on everything that can be in the way"""
    i = np.arange(rays) + .5; ph = np.arccos(1 - 2 * i / rays); th = np.pi * (1 + 5 ** .5) * i; D = np.c_[np.cos(th) * np.sin(ph), np.sin(th) * np.sin(ph), np.cos(ph)]; a = np.zeros(len(P)); w = np.zeros(len(P))
    for d in D:
        u = np.cross(d, [0, 1, 0] if abs(d[1]) < .9 else [1, 0, 0]); u /= np.linalg.norm(u); v = np.cross(d, u); s = np.c_[S @ u, S @ v]; lo = s.min(0) - cell; dim = np.ceil((s.max(0) - lo) / cell).astype(int) + 2; k = ((s - lo) / cell).astype(int); Z = np.full(dim[0] * dim[1], -9.); np.maximum.at(Z, k[:, 0] * dim[1] + k[:, 1], S @ d); q = ((np.c_[P @ u, P @ v] - lo) / cell).astype(int); q = np.clip(q, 0, dim - 1); c = np.maximum(N @ d, 0); see = Z[q[:, 0] * dim[1] + q[:, 1]] < P @ d + eps + .010 * (1 - c); a += c * see; w += c
    return a / np.maximum(w, 1e-6)

def dense(P, F, gap=.004, seed=1):
    g = np.random.default_rng(seed); a, b, c = P[F[:, 0]], P[F[:, 1]], P[F[:, 2]]; A = np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2; n = np.maximum(1, np.ceil(A / gap ** 2)).astype(int); i = np.repeat(np.arange(len(F)), n); r = g.random((len(i), 2)); f = r.sum(1) > 1; r[f] = 1 - r[f]; return a[i] + (b[i] - a[i]) * r[:, :1] + (c[i] - a[i]) * r[:, 1:], i, r
