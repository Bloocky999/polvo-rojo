# Revelado: junta la luz del sol con la bruma según la distancia, el resplandor y el contraste. Saca la imagen, las luces artificiales aparte y un mapa: R bruma, G cercanía (paralaje), B 1 cielo, 0,5 hierba, 0,25 tela
import sys, numpy as np, OpenEXR, cv2
def lee(f):
    with OpenEXR.File(f, separate_channels=True) as e: return {k: np.asarray(v.pixels).astype(np.float32) for p in e.parts for k, v in p.channels.items()}
def bus(d, *t): return next(v for k, v in d.items() if all(q in k for q in t))
rgb = lambda d: np.stack([bus(d, 'Combined.' + c) for c in 'RGB'], -1)
nub = lambda im, s: cv2.GaussianBlur(im, (0, 0), s, borderType=cv2.BORDER_REFLECT)
def filmico(x): x = np.maximum(x, 0); return np.clip((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0, 1)
srgb = lambda x: np.where(x <= 0.0031308, x * 12.92, 1.055 * np.maximum(x, 1e-6) ** (1 / 2.4) - 0.055)
sua = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def revela(base, sale, P):
    d = lee(base + '_sol.exr'); im = rgb(d); z = bus(d, 'Depth.Z'); idx = bus(d, 'Object Index'); ni = np.clip(bus(d, 'Mist'), 0, 1); lu = rgb(lee(base + '_luz.exr')); h, w = z.shape; lu = cv2.resize(lu, (w, h), interpolation=cv2.INTER_CUBIC).clip(0); cie = (z > 5e4).astype(np.float32); Y, X = np.mgrid[0:h, 0:w].astype(np.float32); u, v = X / w, Y / h
    ex = P['expo']; im = im * ex; lu = lu * ex * P.get('klu', 1); sx, sy = P['sol']; ds = np.hypot((u - sx) * w / h, v - sy); halo = np.exp(-ds * 3.2)[..., None]; hz = np.array(P['bruma'], np.float32); hs = np.array(P['brumasol'], np.float32); col = hz + (hs - hz) * halo
    f = ni[..., None] ** P['curva'] * P['tope']; fc = np.exp(-np.abs(v - P['hor'])[..., None] * P.get('kh', 9)) * P.get('kc', 0.55); f = np.where(cie[..., None] > 0.5, fc, np.minimum(f, np.maximum(fc, P['tope']))); lu = lu * (1 - 0.6 * np.where(cie[..., None] > 0.5, 0, f)); im = im * (1 - f) + col * f; im += hs * (np.exp(-ds * 7.5) * P.get('ksol', 0.7))[..., None]
    g = sua(P['hor'], 0.0, v)[..., None] * cie[..., None]; im = im * (1 + (np.array(P.get('ciel', (1, 1, 1)), np.float32) - 1) * g); br = np.maximum(im - 0.9, 0); im = im + 0.05 * nub(br, h / 90) + 0.05 * nub(br, h / 22); lu = lu + 0.22 * nub(lu, h / 120) + 0.16 * nub(lu, h / 28)
    def cur(x): x = filmico(x * 0.92); g = x @ np.array([0.3, 0.59, 0.11], np.float32); x = g[..., None] + (x - g[..., None]) * P.get('sat', 1.0); x = np.clip(x, 0, 1); x = x + P.get('con', 0.12) * (x * x * (3 - 2 * x) - x); s = np.array(P.get('sombra', (0, 0, 0)), np.float32); return np.clip(x + s * (1 - x) ** 3, 0, 1)
    A = cur(im); B = np.clip(cur(im + lu) - A, 0, 1); a8 = (srgb(A) * 255); a8 = a8 + np.random.RandomState(1).normal(0, 0.9, a8.shape); b8 = np.sqrt(B) * 255; q = lambda x: np.clip(x + 0.5, 0, 255).astype(np.uint8)
    cv2.imwrite(sale + '_base.png', q(a8)[..., ::-1]); cv2.imwrite(sale + '_luces.png', q(b8)[..., ::-1]); D = 1 - np.clip(np.log(np.clip(z, 3, 300) / 3) / np.log(100), 0, 1); D = nub(cv2.dilate(D.astype(np.float32), np.ones((5, 5))), h / 270); mece = np.where(idx == 1, 0.5, np.where(idx == 2, 0.25, 0)).astype(np.float32); cv2.imwrite(sale + '_mapa.png', q(np.stack([nub(ni, 0.8), D, np.maximum(nub(mece, 1.0), nub(cie, 0.8))], -1) * 255)[..., ::-1]); cv2.imwrite(sale + '_ver.png', q(srgb(cur(im + lu)) * 255)[..., ::-1])
PAR = {'desierto': dict(expo=0.72, sol=(0.27, 0.30), hor=0.36, ciel=(0.30, 0.36, 0.48), ksol=0.45, kc=0.35, bruma=(0.25, 0.225, 0.24), brumasol=(1.15, 0.60, 0.28), curva=1.0, tope=0.9, sat=1.02, con=0.25, sombra=(0.004, 0.006, 0.012)),
       'bosque': dict(expo=1.45, klu=0.8, sol=(0.50, 0.30), hor=0.45, ciel=(0.55, 0.60, 0.68), ksol=0.28, bruma=(0.20, 0.25, 0.27), brumasol=(0.78, 0.66, 0.46), curva=1.15, tope=0.97, sat=1.12, con=0.35, sombra=(0.002, 0.005, 0.007), kh=2.2, kc=0.9)}
if __name__ == '__main__': n, base, sale = sys.argv[1:4]; revela(base, sale, PAR[n])
