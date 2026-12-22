"""Trains the Study Buddy network from random numbers, using only numpy.
Run: node ai/make-data.mjs && python3 ai/train.py 9
To learn a little more without forgetting: python3 ai/train.py 3 more
There is no machine-learning library here: the forward pass, the gradients and the Adam steps are all written out."""
import json, sys, time
import numpy as np, scipy.sparse as sp
V, D, H = 32768, 56, 160
rng = np.random.default_rng(7); f32 = np.float32
load = lambda n: np.fromfile(f'/tmp/{n}.bin', dtype=np.int32)
meta = json.load(open('/tmp/meta.json')); nT, nI = len(meta['topics']) + 1, len(meta['intents'])
Q, QP, TI, TP, INT, PI, PP, L, LP, LT = [load(n) for n in ['q_ids', 'q_ptr', 't_ids', 't_ptr', 'intent', 'p_ids', 'p_ptr', 'l_ids', 'l_ptr', 'l_topic']]
N, EPOCHS, B = len(INT), int(sys.argv[1]) if len(sys.argv) > 1 else 10, 256

P = {'E': rng.normal(0, .12, (V, D)), 'A': np.zeros(V), 'W': rng.normal(0, 1 / D ** .5, (D, H)) * 2, 'b': np.zeros(H), 'T': rng.normal(0, .05, (H, nT)), 'tb': np.zeros(nT), 'I': rng.normal(0, .05, (H, nI)), 'ib': np.zeros(nI), 'Z': np.eye(D) + rng.normal(0, .02, (D, D))}
P = {k: v.astype(f32) for k, v in P.items()}; TOP = .004
if 'more' in sys.argv:  # carry on from the AI we have, with smaller steps
    old = json.load(open('ai/model.json')); raw = np.fromfile('ai/model.bin', dtype=np.int8); at = 0
    if old['topics'] == meta['topics'] and old['intents'] == meta['intents'] and (old['d'], old['h']) == (D, H):
        for k, shape, scale in old['tensors']: n = int(np.prod(shape)); v = raw[at:at + n].reshape(shape).astype(f32); at += n; P[k] = v * (np.array(scale, f32)[:, None] if isinstance(scale, list) else f32(scale))
        TOP = .0004; print('carrying on from the last AI')
    else: EPOCHS = 9; print('the lessons have changed, so it starts from zero')
M = {k: np.zeros_like(v) for k, v in P.items()}; S = {k: np.zeros_like(v) for k, v in P.items()}
print('parameters:', sum(v.size for v in P.values()))

def batch(ids, ptr, rows, drop):
    n = ptr[rows + 1] - ptr[rows]; r = np.repeat(np.arange(len(rows)), n); start = np.repeat(ptr[rows] - np.concatenate([[0], np.cumsum(n)[:-1]]), n); x = ids[start + np.arange(n.sum())]
    if drop:  # forget some pieces of words, so that it learns not to lean on any one of them
        keep = rng.random(len(x)) > drop; keep[np.concatenate([[0], np.cumsum(n)[:-1]])] = True; x, r = x[keep], r[keep]
    return x, r

def encode(x, r, n):  # attention: each piece gets a weight, and the weights in one question add up to 1
    a = P['A'][x]; top = np.full(n, -1e9, f32); np.maximum.at(top, r, a); w = np.exp(a - top[r]); w /= np.bincount(r, w, n)[r].astype(f32)
    m = sp.csr_matrix((w, (r, x)), shape=(n, V), dtype=f32); return m, w, m @ P['E']

def encode_back(m, w, x, r, h0, g, G):
    G['E'] += m.T @ g; s = np.einsum('ij,ij->i', P['E'][x], g[r]) - np.einsum('ij,ij->i', h0, g)[r]; G['A'] += np.bincount(x, w * s, V).astype(f32)

def softmax(z): z = z - z.max(1, keepdims=True); e = np.exp(z); return e / e.sum(1, keepdims=True)

def step(rows, lr, t):
    G = {k: np.zeros_like(v) for k, v in P.items()}; n = len(rows); x, r = batch(Q, QP, rows, .25); m, w, h0 = encode(x, r, n)
    y = np.tanh(h0 @ P['W'] + P['b']); mask = (rng.random(y.shape) > .15).astype(f32) / .85; yd = y * mask
    pt, pi = softmax(yd @ P['T'] + P['tb']), softmax(yd @ P['I'] + P['ib'])
    want = np.zeros((n, nT), f32); c = TP[rows + 1] - TP[rows]; rr = np.repeat(np.arange(n), c); want[rr, np.concatenate([TI[TP[i]:TP[i + 1]] for i in rows])] = 1; want /= want.sum(1, keepdims=True); want = want * .95 + .05 / nT
    wi = np.full((n, nI), .05 / nI, f32); wi[np.arange(n), INT[rows]] += .95
    loss = [-(want * np.log(pt + 1e-9)).sum(1).mean(), -(wi * np.log(pi + 1e-9)).sum(1).mean()]
    gt, gi = (pt - want) / n, .6 * (pi - wi) / n
    G['T'] += yd.T @ gt; G['tb'] += gt.sum(0); G['I'] += yd.T @ gi; G['ib'] += gi.sum(0)
    gy = (gt @ P['T'].T + gi @ P['I'].T) * mask * (1 - y * y); G['W'] += h0.T @ gy; G['b'] += gy.sum(0); gh = gy @ P['W'].T
    # meaning: pull a question towards the fact that answers it, and away from other facts
    has = np.where(PP[rows + 1] > PP[rows])[0]
    if len(has) > 8:
        k = len(has); pos = np.array([PI[rng.integers(PP[rows[i]], PP[rows[i] + 1])] for i in has]); same = np.array([rng.choice(np.where(LT == LT[p])[0]) for p in pos]); facts = np.unique(np.concatenate([pos, same, rng.integers(0, len(LT), 200)]))
        fx, fr = batch(L, LP, facts, .1); fm, fw, f0 = encode(fx, fr, len(facts)); qz, fz = h0[has] @ P['Z'], f0 @ P['Z']; qn, fn = np.linalg.norm(qz, axis=1, keepdims=True) + 1e-6, np.linalg.norm(fz, axis=1, keepdims=True) + 1e-6; qu, fu = qz / qn, fz / fn; tau = 14.
        p = softmax(tau * qu @ fu.T); good = np.zeros_like(p)
        for j, i in enumerate(has): good[j, np.isin(facts, PI[PP[rows[i]]:PP[rows[i] + 1]])] = 1
        good /= good.sum(1, keepdims=True); loss.append(-(good * np.log(p + 1e-9)).sum(1).mean()); g = .5 * tau * (p - good) / k; gq, gf = g @ fu, g.T @ qu
        gq = (gq - (gq * qu).sum(1, keepdims=True) * qu) / qn; gf = (gf - (gf * fu).sum(1, keepdims=True) * fu) / fn
        G['Z'] += h0[has].T @ gq + f0.T @ gf; gh[has] += gq @ P['Z'].T; encode_back(fm, fw, fx, fr, f0, gf @ P['Z'].T, G)
    encode_back(m, w, x, r, h0, gh, G)
    for k in P:  # Adam
        M[k] += .1 * (G[k] - M[k]); S[k] += .002 * (G[k] * G[k] - S[k]); P[k] -= (lr * (M[k] / (1 - .9 ** t)) / (np.sqrt(S[k] / (1 - .998 ** t)) + 1e-7)).astype(f32)
        if k == 'E': P[k] *= 1 - lr * .004
    return loss

order = rng.permutation(N); val, train = order[:4000], order[4000:]; total = EPOCHS * (len(train) // B); t = 0; t0 = time.time()
def score(rows):
    x, r = batch(Q, QP, rows, 0); _, _, h0 = encode(x, r, len(rows)); y = np.tanh(h0 @ P['W'] + P['b']); a, b = (y @ P['T'] + P['tb']).argmax(1), (y @ P['I'] + P['ib']).argmax(1)
    return np.mean([a[j] in TI[TP[i]:TP[i + 1]] for j, i in enumerate(rows)]), np.mean(b == INT[rows])
for ep in range(EPOCHS):
    rng.shuffle(train); run = []
    for i in range(0, len(train) - B + 1, B):
        t += 1; lr = TOP * min(1, t / 300) * (.5 + .5 * np.cos(np.pi * t / total)) + 1e-5; run.append((step(train[i:i + B], lr, t) + [0])[:3])
    a, b = score(val); print(f'epoch {ep + 1}: loss {np.mean(run, 0).round(3)}, held-back topic {a:.1%}, intent {b:.1%}, {time.time() - t0:.0f}s', flush=True)

tensors, blob = [], b''
for k in ['E', 'A', 'W', 'b', 'T', 'tb', 'I', 'ib', 'Z']:  # store each number in one byte
    v = P[k]; r = v if v.ndim == 2 else v[None]; s = np.maximum(np.abs(r).max(1), 1e-8) / 127 if k != 'E' else np.full(len(r), max(np.abs(r).max(), 1e-8) / 127); q = np.clip(np.round(r / s[:, None]), -127, 127).astype(np.int8); tensors.append([k, list(v.shape), float(s[0]) if k == 'E' or v.ndim == 1 else [float(f'{z:.6g}') for z in s]]); blob += q.tobytes()
json.dump({'d': D, 'h': H, 'topics': meta['topics'], 'intents': meta['intents'], 'parameters': int(sum(v.size for v in P.values())), 'questions': int(N), 'tensors': tensors}, open('ai/model.json', 'w')); open('ai/model.bin', 'wb').write(blob); print('saved', len(blob), 'bytes')
