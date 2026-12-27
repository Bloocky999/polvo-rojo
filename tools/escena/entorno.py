from taller import *
# ---------------------------------------------------------------- ruido y terreno
class Ruido:
    def __init__(s, sem): r = np.random.RandomState(sem); s.p = np.concatenate([r.permutation(512)] * 3); a = r.rand(512) * 2 * np.pi; s.g = np.stack([np.cos(a), np.sin(a)], 1)
    def n(s, x, y):
        i, j = np.floor(x).astype(int), np.floor(y).astype(int); f, h = x - i, y - j; i &= 511; j &= 511; u, v = f * f * f * (f * (f * 6 - 15) + 10), h * h * h * (h * (h * 6 - 15) + 10); q = lambda a, b, dx, dy: (lambda g: g[..., 0] * dx + g[..., 1] * dy)(s.g[s.p[s.p[(i + a) & 511] + ((j + b) & 511)]])
        return 1.5 * ((q(0, 0, f, h) * (1 - u) + q(1, 0, f - 1, h) * u) * (1 - v) + (q(0, 1, f, h - 1) * (1 - u) + q(1, 1, f - 1, h - 1) * u) * v)
    def fbm(s, x, y, o=5, k=0.5):
        t = np.zeros_like(x); a = 1.0
        for q in range(o): t += a * s.n(x + q * 17.3, y - q * 9.1); x, y, a = x * 2.03, y * 2.03, a * k
        return t
    def cresta(s, x, y, o=7, k=0.52): # montañas con aristas y barrancos: cada octava pesa más donde ya hay cresta
        t = np.zeros_like(x); a = 1.0; w = np.ones_like(x)
        for q in range(o): v = (1 - np.abs(s.n(x + q * 31.7, y + q * 13.3))) ** 2; t += a * v * w; w = np.clip(v * 1.6, 0, 1); x, y, a = x * 2.07, y * 2.07, a * k
        return t
sua = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def abanico(alto, m, d0, d1, nd, ang, na, n='terreno', centro=(0, 0)): # malla en abanico desde la cámara: fina cerca y gruesa lejos
    r = d0 * (d1 / d0) ** np.linspace(0, 1, nd); a = np.linspace(-ang, ang, na); Rr, A = np.meshgrid(r, a, indexing='ij'); X, Y = centro[0] + Rr * np.sin(A), centro[1] + Rr * np.cos(A); return malla(X, Y, alto(X, Y), m, n)
def malla(X, Y, Z, m, n='malla'):
    nd, na = X.shape; me = bpy.data.meshes.new(n); co = np.stack([X, Y, Z], -1).reshape(-1, 3).astype(np.float32); i = np.arange(nd * na).reshape(nd, na); q = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)[:, ::-1]; me.from_pydata([], [], []); me.vertices.add(len(co)); me.vertices.foreach_set('co', co.ravel()); me.loops.add(q.size); me.loops.foreach_set('vertex_index', q.ravel().astype(np.int32)); me.polygons.add(len(q)); me.polygons.foreach_set('loop_start', np.arange(0, q.size, 4, dtype=np.int32)); me.update(calc_edges=True); me.validate(); me.materials.append(m); o = liga(bpy.data.objects.new(n, me)); return liso(o)
# siembra: una pieza repetida en muchos puntos (P: x, y, z, giro, tamaño), colgada de las caras de una malla de triángulos
def siembra(hijo, P, n='siembra', alza=0.0):
    P = np.asarray(P, float); N = len(P); 
    if not N: return
    s = P[:, 4]; c = P[:, 3]; h = 1.0; V3 = []; me = bpy.data.meshes.new(n); q = np.zeros((N, 4, 3)); e = s * 0.5
    for i, (a, b) in enumerate([(-1, -1), (1, -1), (1, 1), (-1, 1)]): q[:, i, 0] = P[:, 0] + e * (a * np.cos(c) - b * np.sin(c)); q[:, i, 1] = P[:, 1] + e * (a * np.sin(c) + b * np.cos(c)); q[:, i, 2] = P[:, 2] + alza
    me.from_pydata(q.reshape(-1, 3).tolist(), [], np.arange(N * 4).reshape(-1, 4).tolist()); o = liga(bpy.data.objects.new(n, me)); hijo.parent = o; hijo.location = (0, 0, 0); o.instance_type = 'FACES'; o.use_instance_faces_scale = True; o.instance_faces_scale = 1.0; o.show_instancer_for_render = False; return o
# ---------------------------------------------------------------- obra militar
def saco(m, sem=0): # saco terrero, hundido por el peso
    p = Pieza(); p.caja(m, (0, 0, 0), (0.5, 0.27, 0.15), bisel=0.065, seg=4); o = p.obj('saco'); q = o.modifiers.new('s', 'SUBSURF'); q.levels = q.render_levels = 1; aplica(o); R = random.Random(sem)
    for v in o.data.vertices: c = v.co; k = noise.noise(V((c.x * 6 + sem * 3, c.y * 7, c.z * 5))); c.z += k * 0.02 - 0.035 * (c.x / 0.25) ** 2 * (1 if c.z > 0 else 0.2); c.y += 0.015 * noise.noise(V((c.x * 9, sem * 5, c.z * 9)))
    return liso(o)
def sacos(P, alto=5, sem=1, esp=1): # muro de sacos a soga, siguiendo una línea
    m = mat('arpill', [(0.30, 0.235, 0.145), (0.22, 0.17, 0.105), (0.36, 0.29, 0.19)], 3, 0.96, 0.6, 90); R = random.Random(sem); T = [saco(m, i) for i in range(4)]; O = []
    for a, b in zip(P, P[1:]):
        a, b = V(a), V(b); d = b - a; L = d.length; u = d / L; g = math.atan2(u.y, u.x); n = int(L / 0.44)
        for h in range(alto):
            for f in range(esp):
                for i in range(n + (h % 2)): t = R.choice(T); o = liga(bpy.data.objects.new('s', t.data)); q = a + u * ((i + 0.5 - 0.5 * (h % 2)) * 0.44) + V((-u.y, u.x, 0)) * (f * 0.26); o.location = q + V((R.gauss(0, 0.012), R.gauss(0, 0.012), 0.075 + h * 0.128)); o.rotation_euler = (R.gauss(0, 0.05), R.gauss(0, 0.04), g + R.gauss(0, 0.06)); O.append(o)
    for t in T: bpy.data.objects.remove(t)
    return O
def hesco(n, M, alto=1.37, sem=0): # celdas de malla y geotextil llenas de tierra
    tela = mat('geotex', [(0.36, 0.29, 0.19), (0.28, 0.225, 0.145)], 2.2, 0.97, 0.5, 34); tie = mat('tierra', [(0.30, 0.23, 0.145), (0.21, 0.16, 0.10)], 6, 0.98, 0.9, 30); hi = mat('alambre', [(0.24, 0.24, 0.23)], rug=0.45, metal=0.8); O = []; p = Pieza(); w = 1.06
    for i in range(n):
        q = Pieza(); g = bmesh.ops.create_grid(q.bm, x_segments=1, y_segments=1, size=0.1); bmesh.ops.delete(q.bm, geom=g['verts'], context='VERTS'); g = bmesh.ops.create_cube(q.bm, size=1)['verts']; bmesh.ops.scale(q.bm, vec=(w, w, alto), verts=g); bmesh.ops.subdivide_edges(q.bm, edges=q.bm.edges[:], cuts=9, use_grid_fill=True); [setattr(f, 'material_index', q.mi(tela)) for f in q.bm.faces]
        for v in q.bm.verts:
            c = v.co; bx, by = c.x / (w / 2), c.y / (w / 2); z = (c.z + alto / 2) / alto; k = 0.055 * (0.5 + 0.5 * C((z * 9 % 1 - 0.5) * 2 * PI)) + 0.02 * noise.noise(V((c.x * 5 + i * 9 + sem, c.y * 5, c.z * 5)))
            if abs(bx) > 0.99: c.x += math.copysign(k * C(by * PI / 2) ** 0.5 if abs(by) < 1 else 0, bx)
            if abs(by) > 0.99: c.y += math.copysign(k * C(bx * PI / 2) ** 0.5 if abs(bx) < 1 else 0, by)
        o = q.obj('hesco'); o.location = (i * w, 0, alto / 2); O.append(liso(o)); t = Pieza(); t.bola(tie, (i * w, 0, alto - 0.12), 0.5, (1.05, 1.05, 0.42), n=24); tt = t.obj('t'); 
        for v in tt.data.vertices: v.co.z += 0.05 * noise.noise(V((v.co.x * 7, v.co.y * 7, 1)))
        O.append(liso(tt))
        for x in (-w / 2, w / 2):
            for y in (-w / 2, w / 2): p.cil(hi, (i * w + x, y, 0), (i * w + x, y, alto + 0.04), 0.006, n=6)
        for s in (-1, 1):
            for z in range(10): p.cil(hi, (i * w - w / 2, s * (w / 2 + 0.03), z * alto / 9), (i * w + w / 2, s * (w / 2 + 0.03), z * alto / 9), 0.0035, n=5)
            for x in range(9): p.cil(hi, (i * w - w / 2 + x * w / 8, s * (w / 2 + 0.03), 0), (i * w - w / 2 + x * w / 8, s * (w / 2 + 0.03), alto), 0.0035, n=5)
    O.append(p.obj('malla')); return junta(O, 'hesco', M)
def madera(): return mat('madera', [(0.20, 0.135, 0.075), (0.12, 0.08, 0.045), (0.27, 0.19, 0.11)], 3, 0.85, 0.5, 30, dist=2)
def red_camo(P, sem=0, cols=((0.10, 0.095, 0.05), (0.17, 0.14, 0.08), (0.06, 0.065, 0.035)), nr=2600, tm=1.0): # red mimética: retales colgados de una superficie que cuelga entre postes. P(u, v) → punto
    R = random.Random(sem); ms = [mat('red%d%d' % (sem, i), [c], rug=0.95, trans=0.35) for i, c in enumerate(cols)]; p = Pieza(); hi = mat('cuerda', [(0.05, 0.045, 0.03)], rug=0.95); n = 26
    for i in range(n + 1):
        for a, b in ((0, 1), (1, 0)):
            q = [P(i / n, j / 14) if a == 0 else P(j / 14, i / n) for j in range(15)]; [p.cil(hi, x, y, 0.0025, n=4, tapas=False) for x, y in zip(q, q[1:])]
    for _ in range(nr):
        u, v = R.random(), R.random(); 
        if noise.noise(V((u * 6 + sem, v * 6, 3))) < -0.22: continue
        p._parte(); c = V(P(u, v)); m = R.choice(ms); i = p.mi(m); a = R.uniform(0, 6.28); L, w = R.uniform(0.07, 0.17) * tm, R.uniform(0.02, 0.045) * tm; d = V((C(a), S(a), R.uniform(-0.75, 0.1))).normalized(); e = V((-S(a), C(a), R.uniform(-0.3, 0.3))) * w; k = V((0, 0, -R.uniform(0.0, 0.05))); vs = [p.bm.verts.new(q) for q in (c - e, c + e, c + d * L + e * 0.8 + k, c + d * L - e * 0.8 + k)]; p.bm.faces.new(vs).material_index = i
    return p.obj('red', liso=False)
def torre(M, alto=4.2, us=1, sem=0): # torre de vigilancia de madera, con parapeto de sacos o de tablas
    md = madera(); ch = mat('chapa', [(0.16, 0.15, 0.13), (0.22, 0.13, 0.08), (0.12, 0.12, 0.11)], 5, 0.6, 0.3, 20, metal=0.4); p = Pieza(); w = 1.25
    for x in (-w, w):
        for y in (-w, w): p.caja(md, (x * 1.05, y * 1.05, alto / 2 + 1.05), (0.15, 0.15, alto + 2.1), bisel=0.008)
    for s in (-1, 1):
        for a, b in (((-w, s * w, 0.3), (w, s * w, alto - 0.2)), ((w, s * w, 0.3), (-w, s * w, alto - 0.2)), ((s * w, -w, 0.3), (s * w, w, alto - 0.2)), ((s * w, w, 0.3), (s * w, -w, alto - 0.2))): p.cil(md, a, b, 0.045, n=6)
    for i in range(12): p.caja(md, (0, -w - 0.1 + i * (2 * w + 0.2) / 11, alto), (2 * w + 0.4, 0.21, 0.045), bisel=0.004)
    for i in range(9 if not us else 0):
        for s in (-1, 1): p.caja(md, (-w + i * w / 4, s * (w + 0.09), alto + 0.52), (0.29, 0.03, 1.0), bisel=0.004); p.caja(md, (s * (w + 0.09), -w + i * w / 4, alto + 0.52), (0.03, 0.29, 1.0), bisel=0.004)
    for i in range(14): p.caja(ch, (0, -w - 0.45 + i * (2 * w + 0.9) / 13, alto + 2.25 + 0.012 * (i % 2)), (2 * w + 1.0, 0.24, 0.02), rot=(0.02, 0.09, 0), bisel=0.003)
    for i in range(int(alto / 0.32)): p.cil(md, (w + 0.35 - i * 0.02, -0.2, 0.3 + i * 0.32), (w + 0.35 - i * 0.02, 0.22, 0.3 + i * 0.32), 0.022, n=6)
    for y in (-0.2, 0.22): p.cil(md, (w + 0.4, y, 0), (w + 0.12, y, alto + 0.6), 0.035, n=6)
    O = [p.obj('torre')]
    if us: h = alto + 0.02; O += sacos([(-w, -w, h), (w, -w, h), (w, w, h), (-w, w, h), (-w, -w, h)], 7, sem + 4)
    return junta(O, 'torre', M)
def mastil(M, h=9): # antena con sus vientos
    g = mat('galva', [(0.30, 0.30, 0.30)], rug=0.4, metal=0.7); p = Pieza(); r = 0.13; P = [V((C(a) * r, S(a) * r, 0)) for a in (0.5, 2.6, 4.7)]
    for i, a in enumerate(P):
        p.cil(g, a, a + V((0, 0, h)), 0.014, n=8); b = P[(i + 1) % 3]
        for k in range(int(h / 0.32)): p.cil(g, a + V((0, 0, k * 0.32)), b + V((0, 0, (k + 1) * 0.32)), 0.006, n=5)
    for i in range(3): p.cil(g, (0, 0, h - 0.3 - i * 0.6), (0, 0.0, h - 0.3 - i * 0.6 + 0.01), 0.02); p.cil(g, (-0.7 + 0.12 * i, 0, h - 0.4 - i * 0.55), (0.7 - 0.12 * i, 0, h - 0.4 - i * 0.55), 0.009, n=6)
    p.cil(g, (0, 0, h), (0, 0, h + 1.9), 0.009, 0.004, n=6)
    for a in (0.4, 2.5, 4.6): p.cil(g, (0, 0, h * 0.82), (C(a) * 4.5, S(a) * 4.5, 0), 0.004, n=5)
    return junta([p.obj('mastil')], 'mastil', M)
def bidones(M, sem=0):
    a = mat('bidon', [(0.06, 0.075, 0.045), (0.05, 0.05, 0.035), (0.15, 0.07, 0.035)], 4, 0.6, 0.3, 18, metal=0.3); p = Pieza(); 
    for x, y in ((0, 0), (0.62, 0.1), (0.3, 0.6)): p.cil(a, (x, y, 0), (x, y, 0.88), 0.29, n=28); [p.cil(a, (x, y, z), (x, y, z + 0.025), 0.302, n=28) for z in (0.0, 0.29, 0.58, 0.86)]
    return junta([p.obj('bidones')], 'bidones', M)
def cajas(M, sem=0):
    v = mat('cajav', [(0.075, 0.085, 0.045), (0.055, 0.06, 0.035)], 5, 0.75, 0.2, 40); md = madera(); p = Pieza(); R = random.Random(sem)
    for x, y, z, w, d, h in ((0, 0, 0, 0.95, 0.5, 0.36), (0.08, 0.04, 0.37, 0.8, 0.42, 0.3), (-0.75, 0.1, 0, 0.42, 0.5, 0.42), (0.78, -0.05, 0, 0.3, 0.42, 0.24), (0.8, 0.0, 0.245, 0.3, 0.16, 0.19)): p.caja(v, (x, y, z + h / 2), (w, d, h), rot=(0, 0, R.gauss(0, 0.07)), bisel=0.012); [p.caja(md, (x + s * w * 0.33, y, z + h / 2), (0.045, d + 0.02, h + 0.02), bisel=0.004) for s in (-1, 1)] if w > 0.7 else 0
    return junta([p.obj('cajas')], 'cajas', M)
# ---------------------------------------------------------------- vehículos (miran hacia +y)
def rueda(p, x, y, z, r, w, lado, goma, llanta):
    p.cil(goma, (x - w / 2, y, z), (x + w / 2, y, z), r, n=36); [p.cil(goma, (x - w / 2 - 0.012, y, z), (x + w / 2 + 0.012, y, z), r * 0.93, n=36)]
    for i in range(24): a = i * PI / 12; [p.caja(goma, (x + s * w * 0.26, y + C(a + s * 0.07) * r, z + S(a + s * 0.07) * r), (w * 0.44, r * 0.14, 0.035), rot=(a - PI / 2, 0, s * 0.35), bisel=0.004) for s in (-1, 1)]
    q = x + lado * (w / 2 + 0.014); p.cil(llanta, (q - lado * 0.03, y, z), (q, y, z), r * 0.56, n=28); p.cil(llanta, (q, y, z), (q + lado * 0.035, y, z), r * 0.24, r * 0.18, n=18); [p.cil(goma, (q, y + C(k * PI / 4) * r * 0.4, z + S(k * PI / 4) * r * 0.4), (q + lado * 0.014, y + C(k * PI / 4) * r * 0.4, z + S(k * PI / 4) * r * 0.4), 0.022, n=8) for k in range(8)]
def humvee(M, luces=1):
    ch = mat('arena', [(0.36, 0.29, 0.185), (0.31, 0.25, 0.155), (0.40, 0.33, 0.22)], 1.6, 0.72, 0.12, 60); go = mat('goma', [(0.022, 0.021, 0.02), (0.05, 0.043, 0.034)], 7, 0.92, 0.4, 50); ne = mat('negro', [(0.02, 0.02, 0.02)], rug=0.6); vi = mat('vidrio', [(0.012, 0.016, 0.018)], rug=0.06); p = Pieza(); W = 1.05
    p.perfil(ch, [(-2.2, 0.62), (-2.25, 0.95), (-2.2, 1.12), (0.62, 1.12), (2.0, 1.02), (2.18, 0.92), (2.2, 0.62), (1.95, 0.55), (-1.95, 0.55)], -W, W, 0.03) # caja baja y capó
    p.perfil(ch, [(-2.18, 1.1), (-2.1, 1.3), (-1.0, 1.8), (-0.85, 1.83), (0.42, 1.83), (0.52, 1.8), (0.82, 1.14)], -W + 0.06, W - 0.06, 0.03) # cabina con la trasera inclinada
    p.caja(ne, (0, 2.19, 0.86), (1.1, 0.05, 0.26), bisel=0.01); [p.caja(ch, (-0.42 + i * 0.14, 2.215, 0.86), (0.045, 0.03, 0.26), bisel=0.006) for i in range(7)]; [p.caja(ne, (0, 0.95 + i * 0.09, 1.085 - i * 0.006), (0.7, 0.03, 0.03), bisel=0.004) for i in range(6)]
    for s in (-1, 1):
        for a, b in ((-0.02, 0.44), (-0.92, -0.14)): p.caja(vi, (s * (W - 0.055), (a + b) / 2, 1.5), (0.02, b - a, 0.38), bisel=0.02); p.caja(ch, (s * (W + 0.0), (a + b) / 2 + 0.05, 0.95), (0.025, b - a + 0.2, 0.55), bisel=0.02); p.caja(ne, (s * (W + 0.02), a + 0.02, 1.12), (0.03, 0.14, 0.03), bisel=0.006)
        p.caja(vi, (s * 0.45, 0.675, 1.48), (0.76, 0.02, 0.5), rot=(0.42, 0, 0), bisel=0.015); p.caja(ne, (s * (W + 0.17), 0.62, 1.42), (0.18, 0.05, 0.27), bisel=0.02); p.cil(ne, (s * W, 0.66, 1.25), (s * (W + 0.14), 0.62, 1.38), 0.012)
        for y in (1.62, -1.68): rueda(p, s * (W - 0.12), y, 0.47, 0.47, 0.31, s, go, ch); p.cil(ne, (s * (W - 0.33), y, 0.5), (s * (W - 0.02), y, 0.5), 0.56, n=30)
        p.cil(mat('faro', [(0.8, 0.75, 0.6)], rug=0.2, luz=((1, 0.83, 0.55), 60 * luces)) if luces else vi, (s * 0.78, 2.17, 0.88), (s * 0.78, 2.215, 0.88), 0.085, n=20); p.caja(mat('piloto', [(0.3, 0.02, 0.015)], rug=0.3, luz=((1, 0.05, 0.02), 7 * luces)), (s * 0.86, -2.24, 0.95), (0.12, 0.03, 0.08), bisel=0.008)
        p.cil(ne, (s * 0.7, -2.05, 1.2), (s * 0.72, -2.25, 3.9), 0.007, 0.003, n=6)
    p.caja(ne, (0, 2.3, 0.62), (1.9, 0.12, 0.16), bisel=0.03); p.caja(ne, (0, -2.28, 0.62), (1.9, 0.1, 0.16), bisel=0.03); p.cil(ch, (0, -0.25, 1.83), (0, -0.25, 1.87), 0.46, n=32)
    for a0 in range(9): a = a0 * PI / 9 + PI * 0.0; p.caja(ch, (C(a) * 0.46, -0.25 + S(a) * 0.46, 2.04), (0.17, 0.02, 0.36), rot=(0, 0, a + PI / 2), bisel=0.004)
    p.caja(ne, (0, 0.38, 2.1), (0.1, 0.55, 0.13), bisel=0.02); p.cil(ne, (0, 0.62, 2.12), (0, 1.55, 2.12), 0.02); p.cil(ne, (0, 0.62, 2.12), (0, 1.1, 2.12), 0.034); p.caja(mat('cajamun', [(0.07, 0.08, 0.045)], rug=0.7), (-0.17, 0.42, 2.05), (0.17, 0.32, 0.2), bisel=0.01)
    lo = mat('petate', [(0.13, 0.115, 0.07), (0.09, 0.085, 0.05)], 6, 0.95, 0.5, 30); [p.cil(lo, (-0.75 + i * 0.5, -1.75, 1.56 - 0.0), (-0.3 + i * 0.5, -1.72, 1.58), 0.15, n=16) for i in range(3)]
    return junta([p.obj('humvee')], 'humvee', M)
def jeep(M, luces=1): # todoterreno ligero de los ochenta, con capota de lona
    ve = mat('verdem', [(0.045, 0.055, 0.028), (0.06, 0.068, 0.036), (0.036, 0.043, 0.023)], 1.8, 0.6, 0.12, 60); go = mat('goma', [(0.022, 0.021, 0.02), (0.05, 0.043, 0.034)], 7, 0.92, 0.4, 50); ne = mat('negro', [(0.02, 0.02, 0.02)], rug=0.6); vi = mat('vidrio', [(0.012, 0.016, 0.018)], rug=0.06); lo = mat('capota', [(0.075, 0.075, 0.042), (0.055, 0.055, 0.032)], 4, 0.95, 0.6, 18); p = Pieza(); W = 0.76
    p.perfil(ve, [(-1.9, 0.52), (-1.92, 1.02), (0.55, 1.02), (0.6, 1.06), (1.75, 1.0), (1.88, 0.93), (1.9, 0.52)], -W, W, 0.025); p.perfil(lo, [(-1.9, 1.0), (-1.84, 1.78), (-1.6, 1.86), (0.2, 1.88), (0.34, 1.83), (0.62, 1.03)], -W + 0.02, W - 0.02, 0.035)
    p.caja(vi, (0, 0.52, 1.45), (1.28, 0.02, 0.5), rot=(0.32, 0, 0), bisel=0.012); p.caja(ve, (0, 0.53, 1.45), (0.05, 0.03, 0.52), rot=(0.32, 0, 0), bisel=0.006)
    for s in (-1, 1):
        p.caja(vi, (s * (W - 0.018), -0.12, 1.42), (0.02, 0.62, 0.46), bisel=0.02); p.caja(vi, (s * (W - 0.018), -1.15, 1.42), (0.02, 0.85, 0.42), bisel=0.04); p.caja(ne, (s * W, -0.1, 0.8), (0.012, 0.75, 0.42), bisel=0.02); p.caja(ne, (s * (W + 0.13), 0.55, 1.3), (0.13, 0.03, 0.19), bisel=0.015); p.cil(ne, (s * W, 0.58, 1.1), (s * (W + 0.11), 0.55, 1.22), 0.01)
        for y in (1.18, -1.2): rueda(p, s * (W - 0.1), y, 0.36, 0.36, 0.2, s, go, ve); p.caja(ve, (s * (W - 0.02), y, 0.83), (0.24, 0.98, 0.05), bisel=0.02)
        p.cil(mat('faro', [(0.8, 0.75, 0.6)], rug=0.2, luz=((1, 0.83, 0.55), 60 * luces)) if luces else vi, (s * 0.56, 1.88, 0.84), (s * 0.56, 1.925, 0.84), 0.09, n=20); p.caja(mat('piloto', [(0.3, 0.02, 0.015)], rug=0.3, luz=((1, 0.05, 0.02), 7 * luces)), (s * 0.62, -1.93, 0.8), (0.1, 0.03, 0.07), bisel=0.008)
    [p.caja(ne, (-0.3 + i * 0.12, 1.905, 0.8), (0.05, 0.02, 0.3), bisel=0.006) for i in range(6)]; p.caja(ne, (0, 2.0, 0.54), (1.5, 0.1, 0.13), bisel=0.02); p.caja(ne, (0, -1.98, 0.54), (1.5, 0.08, 0.13), bisel=0.02); p.cil(go, (0.15, -1.98, 0.98), (0.15, -2.13, 0.98), 0.35, n=30); p.cil(ve, (0.15, -2.13, 0.98), (0.15, -2.15, 0.98), 0.19, n=24); p.caja(ve, (-0.5, -2.0, 0.9), (0.18, 0.15, 0.45), bisel=0.02); p.cil(ne, (-0.66, -1.9, 1.05), (-0.7, -2.1, 3.7), 0.007, 0.003, n=6); p.cil(lo, (-0.55, 1.35, 1.17), (0.45, 1.35, 1.17), 0.12, n=16)
    return junta([p.obj('jeep')], 'jeep', M)
# ---------------------------------------------------------------- vegetación
def abeto(sem, h=17, pelado=0.12, dens=1.0): # tronco y verticilos de ramas que caen, cada una con sus ramillas de agujas
    R = random.Random(sem); co = mat('corteza', [(0.085, 0.06, 0.042), (0.05, 0.036, 0.026), (0.13, 0.10, 0.075)], 7, 0.95, 1.0, 22); ag = [mat('agujas%d' % i, [c], rug=0.75, trans=0.25) for i, c in enumerate([(0.022, 0.042, 0.018), (0.034, 0.058, 0.022), (0.05, 0.07, 0.03)])]; vs, fs, mi = [], [], []
    def cinta(a, b, w, m, up=V((0, 0, 1))):
        d = (b - a); l = d.cross(up); l = l.normalized() * w if l.length > 1e-5 else V((w, 0, 0)); i = len(vs); vs.extend([a - l, a + l, b]); fs.append((i, i + 1, i + 2)); mi.append(m)
    z = h * pelado; r0 = h * 0.0125
    while z < h * 0.985:
        k = (z - h * pelado) / (h * (1 - pelado)); L = (h * 0.215) * (1 - k) ** 0.82 * (0.55 + 0.45 * min(1, k * 7)) + 0.12; n = max(4, int((7 if k < 0.8 else 5) * dens)); a0 = R.uniform(0, 6.28)
        for i in range(n):
            a = a0 + i * 2 * PI / n + R.gauss(0, 0.16); l = L * R.uniform(0.72, 1.12); base = V((0, 0, z + R.uniform(-0.09, 0.09))); dr = V((C(a), S(a), 0)); cae = 0.42 - 0.75 * k; P = [base + dr * (l * t) + V((0, 0, l * (-cae * t + 0.22 * t * t))) for t in (0, 0.25, 0.5, 0.75, 1.0)]; [cinta(P[j], P[j + 1], 0.014 * (1 - j / 5) + 0.004, 3) for j in range(4)]
            m = int(max(6, l * 9.5) * dens)
            for j in range(m):
                t = (j + 0.6) / m; q = t * 4; e = min(3, int(q)); c = P[e].lerp(P[e + 1], q - e); s = -1 if j % 2 else 1; w = (0.13 + 0.42 * (1 - t) ** 0.7 * min(1, t * 5)) * min(1, l / 1.4) * R.uniform(0.75, 1.2); sd = V((-S(a) * s, C(a) * s, 0)); d = (sd * 0.82 + dr * 0.55 + V((0, 0, -0.3 - 0.25 * R.random()))).normalized(); tip = c + d * w; cinta(c, tip, 0.03, R.randrange(3)); g = int(5 + w * 16)
                for u in range(g): b = c.lerp(tip, (u + 0.5) / g); o = (V((R.gauss(0, 1), R.gauss(0, 1), R.gauss(-0.25, 0.8)))).normalized(); cinta(b, b + o * R.uniform(0.045, 0.09) + d * 0.03, 0.011, R.randrange(3), d)
        z += (0.34 + 0.2 * (1 - k)) * (0.85 + 0.3 * R.random()) / dens
    me = bpy.data.meshes.new('abeto'); me.from_pydata([tuple(v) for v in vs], [], fs); [me.materials.append(m) for m in ag + [co]]; me.polygons.foreach_set('material_index', np.array(mi, dtype=np.int32)); o = liga(bpy.data.objects.new('abeto', me)); p = Pieza(); p.cil(co, (0, 0, -0.4), (0, 0, h * 0.5), r0 * 1.25, r0 * 0.65, n=14); p.cil(co, (0, 0, h * 0.5), (0, 0, h), r0 * 0.65, 0.01, n=10)
    for i in range(int(18 * pelado * 8)): a, zz = R.uniform(0, 6.28), R.uniform(1.4, max(1.6, h * pelado * 1.1)); p.cil(co, (0, 0, zz), (C(a) * R.uniform(0.25, 0.9), S(a) * R.uniform(0.25, 0.9), zz - 0.12), 0.013, 0.004, n=5) # ramas secas de abajo
    t = p.obj('tronco'); bpy.ops.object.select_all(action='DESELECT'); t.select_set(True); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.join(); return o
def mata(sem, h=0.35, n=26, cols=((0.16, 0.15, 0.06), (0.10, 0.11, 0.04), (0.23, 0.19, 0.09)), abre=0.55, ancho=0.006): # mata de hierba
    R = random.Random(sem); ms = [mat('hoja%.3f%d' % (cols[0][0], i), [c], rug=0.8, trans=0.35) for i, c in enumerate(cols)]; p = Pieza()
    for _ in range(n):
        a = R.uniform(0, 6.28); b = V((R.gauss(0, 0.06), R.gauss(0, 0.06), 0)); l = h * R.uniform(0.5, 1.15); d = V((C(a), S(a), 0)) * (abre * l * R.uniform(0.2, 1)); w = V((-S(a), C(a), 0)) * ancho; m = p.mi(R.choice(ms)); P = [b, b + d * 0.35 + V((0, 0, l * 0.6)), b + d + V((0, 0, l * 0.95))]; q = [p.bm.verts.new(P[0] - w), p.bm.verts.new(P[0] + w), p.bm.verts.new(P[1] + w * 0.8), p.bm.verts.new(P[1] - w * 0.8), p.bm.verts.new(P[2])]; p.bm.faces.new(q[:4]).material_index = m; p.bm.faces.new((q[3], q[2], q[4])).material_index = m
    return p.obj('mata', liso=False)
def piedra(sem, m, r=1.0):
    p = Pieza(); g = bmesh.ops.create_icosphere(p.bm, subdivisions=3, radius=r)['verts']; p.mi(m); [setattr(v, 'co', v.co * (1 + 0.3 * noise.noise(v.co * 1.3 + V((sem * 5, 0, 0))) + 0.1 * noise.noise(v.co * 3.7 + V((0, sem * 3, 0))))) for v in g]; [setattr(v.co, 'z', v.co.z * 0.62) for v in g]; return p.obj('piedra')
# ---------------------------------------------------------------- luz, cámara y salida
def cielo(elev, giro, fuerza=1.0, polvo=1.0, aire=1.0): # giro: hacia dónde queda el sol (0 = delante de la cámara, +y)
    s = bpy.context.scene; w = bpy.data.worlds.new('cielo'); s.world = w; w.use_nodes = True; t = w.node_tree; b = t.nodes['Background']; k = t.nodes.new('ShaderNodeTexSky'); tipos = [i.identifier for i in k.bl_rna.properties['sky_type'].enum_items]; k.sky_type = 'MULTIPLE_SCATTERING' if 'MULTIPLE_SCATTERING' in tipos else tipos[0]; k.sun_elevation = math.radians(elev); k.sun_rotation = math.radians(giro); k.sun_disc = False
    for a, v in (('air_density', aire), ('aerosol_density', polvo), ('dust_density', polvo)):
        if hasattr(k, a): setattr(k, a, v)
    t.links.new(k.outputs[0], b.inputs[0]); b.inputs[1].default_value = fuerza; return k
def sol(elev, giro, fuerza, color, ang=0.02): l = bpy.data.lights.new('sol', 'SUN'); l.energy = fuerza; l.color = color; l.angle = ang; o = liga(bpy.data.objects.new('sol', l)); e, g = math.radians(elev), math.radians(giro); d = V((S(g) * C(e), C(g) * C(e), S(e))); o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); return o
def lampara(p, color, w, r=0.06): l = bpy.data.lights.new('lampara', 'POINT'); l.energy = w; l.color = color; l.shadow_soft_size = r; o = liga(bpy.data.objects.new('lampara', l)); o.location = p; o['lamp'] = 1; return o
def foco(p, hacia, color, w, ang=55, r=0.08): l = bpy.data.lights.new('foco', 'SPOT'); l.energy = w; l.color = color; l.spot_size = math.radians(ang); l.spot_blend = 0.6; l.shadow_soft_size = r; o = liga(bpy.data.objects.new('foco', l)); o.location = p; o.rotation_euler = (V(p) - V(hacia)).to_track_quat('Z', 'Y').to_euler(); o['lamp'] = 1; return o
def camara(p, mira, mm=32, fst=0, foc=10): c = bpy.data.cameras.new('cam'); c.lens = mm; c.clip_end = 60000; c.clip_start = 0.05; o = liga(bpy.data.objects.new('cam', c)); o.location = p; o.rotation_euler = (V(p) - V(mira)).to_track_quat('Z', 'Y').to_euler(); bpy.context.scene.camera = o; return o
def saca(ruta, w, h, spp, capas=True, bruma=20000):
    s = bpy.context.scene; ms = s.world.mist_settings; ms.start, ms.depth, ms.falloff = 0, bruma, 'INVERSE_QUADRATIC'; s.view_layers[0].use_pass_mist = capas; r = s.render; r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100; s.cycles.samples = spp; s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = 0.02; s.cycles.use_denoising = True; s.cycles.max_bounces = 6; s.cycles.transparent_max_bounces = 8; s.cycles.sample_clamp_indirect = 6; s.view_layers[0].use_pass_z = capas; s.view_layers[0].use_pass_object_index = capas; i = r.image_settings
    if hasattr(i, 'media_type'): i.media_type = 'MULTI_LAYER_IMAGE'
    i.file_format = 'OPEN_EXR_MULTILAYER'; i.color_depth = '16'; r.filepath = ruta; bpy.ops.render.render(write_still=True)
def solo_lamparas(): # segunda pasada: nada más que la luz artificial, para poder hacerla temblar en el juego
    s = bpy.context.scene; s.world.node_tree.nodes['Background'].inputs[1].default_value = 0
    for o in s.objects:
        if o.type == 'LIGHT' and not o.get('lamp'): o.hide_render = True
def marca(o, i=1): # índice de objeto: 1 se mece con el viento, 2 tela
    o.pass_index = i; [marca(c, i) for c in o.children]; return o
