#!/usr/bin/env python3
"""CMU motion capture (free to use, BVH conversion by B. Hahne) to small looping clips.
Each bone is stored as its world rotation relative to the T-pose, so any body can wear any clip.
usage: build_motion.py <dir of .bvh> <out dir>"""
import sys, json, gzip, struct, numpy as np
SRC, OUT = sys.argv[1], sys.argv[2]
MAP = dict(hips='Hips', spine1='LowerBack', spine2='Spine', chest='Spine1', neck='Neck1', head='Head')
for a, b in (('L', 'Left'), ('R', 'Right')): MAP.update({'clav' + a: b + 'Shoulder', 'arm' + a: b + 'Arm', 'fore' + a: b + 'ForeArm', 'hand' + a: b + 'Hand', 'thigh' + a: b + 'UpLeg', 'shin' + a: b + 'Leg', 'foot' + a: b + 'Foot', 'toe' + a: b + 'ToeBase'})
NAMES = list(MAP)
# name: file, start, end (seconds; None = find one stride), fps
CLIPS = dict(walk=('07_01', None, None, 30), stroll=('07_04', None, None, 30), idleA=('40_10', 37, 49, 15), idleB=('40_10', 9, 21, 15), idleC=('40_11', 1.5, 13.5, 15), idleD=('40_11', 27, 39, 15), talkA=('18_08', 1.5, 16.5, 15), talkB=('19_08', 1.5, 16.5, 15), laptop=('79_85', .6, 8, 15), phone=('79_36', .3, 4.2, 15), sip=('13_09', .5, 8.5, 15), mope=('111_14', .5, 10, 15))
def rot(ax, d):
    c, s = np.cos(np.radians(d)), np.sin(np.radians(d)); o, z = np.ones_like(c), np.zeros_like(c)
    m = dict(X=[[o, z, z], [z, c, -s], [z, s, c]], Y=[[c, z, s], [z, o, z], [-s, z, c]], Z=[[c, -s, z], [s, c, z], [z, z, o]])[ax]; return np.moveaxis(np.array(m), -1, 0)
def quat(m):
    q = np.empty(m.shape[:-2] + (4,)); t = np.stack([1 + m[..., 0, 0] - m[..., 1, 1] - m[..., 2, 2], 1 - m[..., 0, 0] + m[..., 1, 1] - m[..., 2, 2], 1 - m[..., 0, 0] - m[..., 1, 1] + m[..., 2, 2], 1 + m[..., 0, 0] + m[..., 1, 1] + m[..., 2, 2]], -1); k = t.argmax(-1)
    c = [[t[..., 0], m[..., 1, 0] + m[..., 0, 1], m[..., 0, 2] + m[..., 2, 0], m[..., 2, 1] - m[..., 1, 2]], [m[..., 1, 0] + m[..., 0, 1], t[..., 1], m[..., 2, 1] + m[..., 1, 2], m[..., 0, 2] - m[..., 2, 0]], [m[..., 0, 2] + m[..., 2, 0], m[..., 2, 1] + m[..., 1, 2], t[..., 2], m[..., 1, 0] - m[..., 0, 1]], [m[..., 2, 1] - m[..., 1, 2], m[..., 0, 2] - m[..., 2, 0], m[..., 1, 0] - m[..., 0, 1], t[..., 3]]]
    for i in range(4): s = k == i; q[s] = np.stack([x[s] for x in c[i]], -1)
    return q / np.linalg.norm(q, axis=-1, keepdims=True)
def bvh(f):
    J, st, rows, on = [], [], None, False
    for l in open(f):
        p = l.split()
        if not p: continue
        if rows is None:
            if p[0] in ('ROOT', 'JOINT'): J.append(dict(n=p[1], p=st[-1] if st else -1, o=None, c=[])); st.append(len(J) - 1)
            elif p[0] == 'End': st.append(-9)
            elif p[0] == 'OFFSET' and st[-1] >= 0: J[st[-1]]['o'] = np.array([float(a) for a in p[1:]])
            elif p[0] == 'CHANNELS': J[st[-1]]['c'] = p[2:]
            elif p[0] == '}': st.pop()
            elif p[0] == 'MOTION': rows = []
        elif p[0][0] in '-0123456789.' : rows.append([float(a) for a in p])
    return J, np.array(rows)
def world(J, M):
    k = 0; G, P = [], []
    for j in J:
        R = np.tile(np.eye(3), (len(M), 1, 1)); t = np.tile(j['o'], (len(M), 1)).astype(float)
        for c in j['c']:
            v = M[:, k]; k += 1
            if c.endswith('position'): t[:, 'XYZ'.index(c[0])] = v
            else: R = R @ rot(c[0], v)
        if j['p'] < 0: G.append(R); P.append(t)
        else: G.append(G[j['p']] @ R); P.append(P[j['p']] + np.einsum('nij,nj->ni', G[j['p']], t))
    return np.array(G), np.array(P)
blob, head = bytearray(), dict(names=NAMES, clips={})
for name, (f, a, b, fps) in CLIPS.items():
    J, M = bvh(f'{SRC}/{f}.bvh'); G, P = world(J, M); ix = {j['n']: i for i, j in enumerate(J)}; D = np.array([G[ix[MAP[n]]] @ np.linalg.inv(G[ix[MAP[n]]][0]) for n in NAMES]); H = P[ix['Hips']]; leg = H[0, 1] - (P[ix['LeftFoot']][0, 1] + P[ix['RightFoot']][0, 1]) / 2; D, H, F = D[:, 1:], H[1:], P[:, 1:]
    n = D.shape[1]; hips = H / leg
    if a is None: # one stride: two moments with the same pose
        s = F[ix['LeftFoot']] - F[ix['Hips']]; e = F[ix['RightFoot']] - F[ix['Hips']]; best = (1e9, 0, 0); X = np.c_[s, e, F[ix['LeftHand']] - H, F[ix['RightHand']] - H]
        for i in range(30, n - 100, 3):
            for k in range(100, min(170, n - i - 4)):
                c = np.abs(X[i] - X[i + k]).sum() + 4 * np.abs((X[i + 3] - X[i]) - (X[i + k + 3] - X[i + k])).sum()
                if c < best[0]: best = (c, i, i + k)
        i0, i1 = best[1], best[2]; fade = 0
    else: i0, i1 = int(a * 120), min(int(b * 120), n - 121); fade = 100
    N = max(2, round((i1 - i0) / 120 * fps)); tt = i0 + np.arange(N) * (i1 - i0) / N; idx = np.round(tt).astype(int); q = quat(D[:, idx]); h = hips[idx].copy(); dv = (hips[i1] - hips[i0]); T = (i1 - i0) / 120
    walk = a is None; yaw = np.arctan2(dv[0], dv[2]) if walk else 0
    if not walk: # these actors shuffle round on the spot: take the slow turn out of every frame and keep the posture
        fa = D[0] @ np.array([0, 0, 1.]); an = np.unwrap(np.arctan2(fa[:, 0], fa[:, 2])); k = np.hanning(121); k /= k.sum(); an = np.convolve(np.pad(an, 60, mode='edge'), k, 'valid'); c, z = np.cos(-an), np.sin(-an); o0 = np.zeros_like(c); RR = np.moveaxis(np.array([[c, o0, z], [o0, o0 + 1, o0], [-z, o0, c]]), -1, 0); D = np.einsum('tij,btjk->btik', RR, D); q = quat(D[:, idx])
    if not walk: # face the front: average heading of the hips
        fw = (D[0, idx] @ np.array([0, 0, 1.])).mean(0); yaw = np.arctan2(fw[0], fw[2])
    qe = quat(D[:, [i1]])[:, 0]; 
    if fade: # blend the tail towards the frames before the start
        m = int(fade / 120 * fps)
        for i in range(m):
            w = (i + 1) / (m + 1); w = w * w * (3 - 2 * w); j = max(0, i0 - int((m - i) / fps * 120)); z = quat(D[:, [j]])[:, 0]; s = np.sign((z * q[:, N - m + i]).sum(-1, keepdims=True)); q[:, N - m + i] = q[:, N - m + i] * (1 - w) + z * s * w; h[N - m + i] = h[N - m + i] * (1 - w) + hips[j] * w
        q /= np.linalg.norm(q, axis=-1, keepdims=True)
    else:
        for i in range(N): # spread the leftover difference over the stride
            w = i / N; s = np.sign((qe * quat(D[:, [i0]])[:, 0]).sum(-1, keepdims=True)); q[:, i] += (quat(D[:, [i0]])[:, 0] * s - qe) * np.sign((qe * q[:, i]).sum(-1, keepdims=True)) * w
        q /= np.linalg.norm(q, axis=-1, keepdims=True); h -= dv * (np.arange(N) / N)[:, None]
    cy, sy = np.cos(-yaw), np.sin(-yaw); Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]); qy = np.array([0, np.sin(-yaw / 2), 0, np.cos(-yaw / 2)])
    def mul(a, b): x, y, z, w = a; X, Y, Z, Wb = np.moveaxis(b, -1, 0); return np.stack([w * X + x * Wb + y * Z - z * Y, w * Y - x * Z + y * Wb + z * X, w * Z + x * Y - y * X + z * Wb, w * Wb - x * X - y * Y - z * Z], -1)
    # v' = R v for every bone's world rotation
    q = mul(qy, q); h = h @ Ry.T; h[:, 0] -= h[:, 0].mean(); h[:, 2] -= h[:, 2].mean()
    for i in range(1, N): q[:, i] *= np.where((q[:, i] * q[:, i - 1]).sum(-1, keepdims=True) < 0, -1, 1)
    while len(blob) % 4: blob.append(0)
    o = len(blob); blob.extend(np.round(q.transpose(1, 0, 2) * 32767).astype(np.int16).tobytes()); o2 = len(blob); blob.extend(np.round(h * 16000).clip(-32767, 32767).astype(np.int16).tobytes())
    sp = float(np.hypot(dv[0], dv[2]) / T) if walk else 0; head['clips'][name] = [o, o2, N, round(T, 4), round(sp, 4)]; print(f'{name:8s} {f} frames {N} seconds {T:.2f} speed {sp:.2f} legs/s yaw {np.degrees(yaw):.0f} hip {h[:,1].mean():.2f}')
j = json.dumps(head, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); raw = struct.pack('<I', len(j)) + j + bytes(blob); z = gzip.compress(raw, 9, mtime=0); open(OUT + '/motion.bin.gz', 'wb').write(z); print(len(raw), '->', len(z))
