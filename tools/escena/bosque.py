# Escena 2: un puesto fronterizo en un bosque de abetos, años ochenta, amanecer con niebla. python bosque.py salida ancho alto muestras
import sys, time; from entorno import *; from vehiculos import jeep; from soldados import soldado
OUT, W, H, SPP = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]); t0 = time.time(); nueva(); Z = Ruido(23); R = random.Random(8); G = W > 1000
cam = lambda y: 0.6 + 2.6 * np.sin(y / 34 - 0.15) - 0.6 * np.sin(y / 11)
def alto(x, y):
    d = np.hypot(x, y); q = np.abs(x - cam(y)); rod = np.exp(-((q - 0.82) / 0.27) ** 2); s = 0.10 * Z.fbm(x * 0.45, y * 0.45, 4) + 0.02 * Z.fbm(x * 3, y * 3, 3); s = s * (0.35 + 0.65 * sua(1.2, 2.6, q)) + 0.34 * sua(1.7, 4.2, q) * (0.6 + 0.8 * Z.fbm(x * 0.2 + 4, y * 0.2, 3) ** 2) - 0.085 * rod + 0.05 * np.exp(-(q / 0.4) ** 2)
    m = sua(90, 900, d) * (0.5 + 0.5 * Z.fbm(x / 260, y / 260 + 3, 4)) * 85 + 190 * sua(900, 3200, d) * (0.62 + 0.38 * Z.fbm(x / 900 + 1, y / 900, 4)); return s + m
def tierra():
    m = bpy.data.materials.new('suelo'); m.use_nodes = True; t = m.node_tree; N, L = t.nodes, t.links; b = next(x for x in N if x.type == 'BSDF_PRINCIPLED'); geo = N.new('ShaderNodeNewGeometry'); at = N.new('ShaderNodeAttribute'); at.attribute_name = 'pista'; ag = N.new('ShaderNodeAttribute'); ag.attribute_name = 'agua'
    def ruido(e, d=6): z = N.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value = e; z.inputs['Detail'].default_value = d; L.new(geo.outputs['Position'], z.inputs[0]); return z.outputs[0]
    def rampa(f, P): r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; [e.new(0.5) for _ in range(len(P) - 2)]; [(setattr(e[i], 'position', p), setattr(e[i], 'color', (*c, 1))) for i, (p, c) in enumerate(P)]; L.new(f, r.inputs[0]); return r.outputs[0]
    def mezcla(f, a, c): x = N.new('ShaderNodeMixRGB'); L.new(f, x.inputs[0]); L.new(a, x.inputs[1]); L.new(c, x.inputs[2]); return x.outputs[0]
    hoj = rampa(ruido(3.2, 9), [(0.34, (0.050, 0.036, 0.020)), (0.5, (0.075, 0.062, 0.028)), (0.6, (0.050, 0.066, 0.024)), (0.72, (0.095, 0.072, 0.040))]); bar = rampa(ruido(5, 8), [(0.34, (0.075, 0.056, 0.038)), (0.66, (0.125, 0.098, 0.068))]); c = mezcla(at.outputs['Fac'], hoj, bar); L.new(c, b.inputs['Base Color']); rr = rampa(ag.outputs['Fac'], [(0.35, (0.95,) * 3), (0.7, (0.24,) * 3)]); b.inputs['Specular IOR Level'].default_value = 0.22; L.new(rr, b.inputs['Roughness'])
    q = N.new('ShaderNodeBump'); q.inputs['Distance'].default_value = 0.05; L.new(ruido(11, 9), q.inputs['Height']); L.new(rampa(ag.outputs['Fac'], [(0.35, (0.9,) * 3), (0.7, (0.03,) * 3)]), q.inputs['Strength']); L.new(q.outputs[0], b.inputs['Normal']); return m
CAM = (0.0, 0.0, 1.8); te = abanico(alto, tierra(), 0.6, 4200, 1300 if G else 700, 0.86, 1100 if G else 600); co = np.empty(len(te.data.vertices) * 3, np.float32); te.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3); q = np.abs(co[:, 0] - cam(co[:, 1]))
for n, v in (('pista', 1 - sua(1.3, 2.4, q + 0.5 * Z.fbm(co[:, 0], co[:, 1], 3))), ('agua', np.exp(-((q - 0.82) / 0.2) ** 2) * sua(-0.15, 0.25, Z.fbm(co[:, 0] * 0.3, co[:, 1] * 0.3, 2)))): te.data.attributes.new(n, 'FLOAT', 'POINT').data.foreach_set('value', v.astype(np.float32))
z0 = lambda x, y: float(alto(np.array([x]), np.array([y]))[0]); en = lambda x, y, g=0.0, z=0.0: Matrix.Translation((x, y, z0(x, y) + z)) @ Matrix.Rotation(g, 4, 'Z')
# ---- valla de la frontera, con púas arriba, y la barrera de la pista
VY = 21.0; md = madera(); hm = mat('hormigon', [(0.30, 0.30, 0.28), (0.22, 0.22, 0.20)], 6, 0.9, 0.4, 30); al = mat('alambre', [(0.13, 0.11, 0.09)], rug=0.5, metal=0.8); bl = mat('blanco', [(0.62, 0.60, 0.55), (0.45, 0.43, 0.38)], 5, 0.6); ro = mat('rojo', [(0.36, 0.045, 0.03), (0.24, 0.03, 0.022)], 5, 0.6); ng = mat('negro', [(0.03, 0.03, 0.03)], rug=0.6)
def puas(p, a, b, paso=0.16):
    a, b = V(a), V(b); n = max(2, int((b - a).length / paso)); k = lambda t: a.lerp(b, t) - V((0, 0, 0.05 * 4 * t * (1 - t))); [p.cil(al, k(i / 6), k((i + 1) / 6), 0.0055, n=4, tapas=False) for i in range(6)]
    for i in range(n): c = k((i + R.random() * 0.4) / n); e = V((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized() * 0.026; p.cil(al, c - e, c + e, 0.003, n=3, tapas=False)
cx = float(cam(np.array(VY))); 
for lado in (-1, 1):
    p = Pieza(); x = cx + lado * 3.1; ant = None
    for i in range(10 if lado < 0 else 11):
        y = VY + (i * 0.16 if lado > 0 else i * 0.42); z = z0(x, y); pt = V((x, y, z)); p.caja(hm, pt + V((0, 0, 1.15)), (0.13, 0.13, 2.7), bisel=0.012); p.cil(hm, pt + V((0, 0, 2.48)), pt + V((0, -0.42, 2.82)), 0.05, n=6)
        if ant:
            for h in (0.25, 0.55, 0.85, 1.15, 1.45, 1.75, 2.05, 2.35): puas(p, ant + V((0, -0.07, h)), pt + V((0, -0.07, h)))
            for t in (0.4, 0.75, 1.0): puas(p, ant + V((0, -0.42 * t, 2.48 + 0.34 * t)), pt + V((0, -0.42 * t, 2.48 + 0.34 * t)))
        ant = pt; x += lado * 2.7
    p.obj('valla')
    # concertina encima
    c = Pieza(); L = 24; N = 620; f = lambda i: V((cx + lado * (3.1 + L * i / N), VY + (0.156 if lado < 0 else 0.06) * L * i / N - 0.22 + 0.24 * C(i * 0.55), z0(cx + lado * (3.1 + L * i / N), VY) + 2.86 + 0.24 * S(i * 0.55))); v = [f(i) for i in range(N)]; [c.cil(al, a, b, 0.006, n=3, tapas=False) for a, b in zip(v, v[1:])]; c.obj('concertina')
p = Pieza(); bx, bz = cx - 2.7, z0(cx - 2.7, VY - 0.6); p.caja(hm, (bx, VY - 0.6, bz + 0.5), (0.4, 0.4, 1.1), bisel=0.02); p.caja(ng, (bx - 0.62, VY - 0.6, bz + 1.0), (0.5, 0.34, 0.34), bisel=0.02)
for i in range(11): a = V((bx - 0.3 + i * 0.54, VY - 0.6, bz + 1.0 + 0.004 * i)); p.cil(ro if i % 2 else bl, a, a + V((0.54, 0, 0.004)), 0.055, n=12)
p.caja(md, (bx + 5.75, VY - 0.6, bz + 0.45), (0.14, 0.14, 1.05), bisel=0.01)
def cartel(x, y, w, h, z, g=0.0, m=None): b = Matrix.Translation((x, y, z0(x, y))) @ Matrix.Rotation(g, 4, 'Z'); q = lambda *k: b @ V(k); p.cil(md, q(0, 0.05, -0.1), q(0, 0.05, z + h / 2), 0.04, n=8); p.caja(m or bl, q(0, 0, z), (w, 0.03, h), rot=(0, 0, g), bisel=0.004); return q
q = cartel(cx + 3.7, VY - 1.5, 0.95, 0.62, 1.55, -0.12)
for i, (w, h, zz) in enumerate(((0.80, 0.09, 1.72), (0.62, 0.05, 1.56), (0.70, 0.05, 1.46), (0.45, 0.05, 1.36))): p.caja(ro if i == 0 else ng, q(0, -0.018, zz), (w, 0.012, h), rot=(0, 0, -0.12), bisel=0)
# caseta del puesto, con la luz dentro
kx, ky = cx - 4.6, VY - 1.4; kb = en(kx, ky, 0.18); k = lambda *a: kb @ V(a); vd = mat('verde', [(0.075, 0.095, 0.055), (0.055, 0.072, 0.042)], 5, 0.75, 0.2, 30); cr = mat('cristal', [(1, 0.72, 0.4)], luz=((1, 0.66, 0.32), 3.2)); ro_ = (0, 0, 0.18)
p.caja(vd, k(0, 0, 0.55), (1.5, 1.5, 1.1), rot=ro_, bisel=0.01); p.caja(vd, k(0, 0, 2.18), (1.5, 1.5, 0.3), rot=ro_, bisel=0.01); [p.caja(vd, k(a * 0.7, b * 0.7, 1.6), (0.1, 0.1, 1.0), rot=ro_, bisel=0.004) for a in (-1, 0, 1) for b in (-1, 1)]; p.caja(cr, k(0, 0, 1.58), (1.36, 1.36, 0.9), rot=ro_, bisel=0); p.caja(ng, k(0, 0, 2.38), (1.9, 1.9, 0.1), rot=ro_, bisel=0.01); p.obj('puesto'); lampara(k(0.3, -1.15, 1.7), (1, 0.62, 0.3), 45, 0.2)
# ---- torre al otro lado, farol y quien vigila
tx, ty = cx - 8.6, VY + 15; torre(en(tx, ty, 0.12), 6.4, 0); soldado('eu', 'manoen', 31, M=Matrix.Translation((tx, ty, z0(tx, ty) + 6.43)) @ Matrix.Rotation(2.7, 4, 'Z')); lampara((tx, ty, z0(tx, ty) + 8.2), (1, 0.7, 0.42), 170)
p = Pieza(); fx, fy = cx + 3.5, VY + 0.9; fz = z0(fx, fy); p.cil(md, (fx, fy, fz - 0.2), (fx, fy, fz + 6.4), 0.1, r2=0.075, n=10); p.cil(ng, (fx, fy, fz + 6.1), (fx - 1.1, fy - 0.2, fz + 6.45), 0.025, n=6); p.cil(ng, (fx - 1.1, fy - 0.2, fz + 6.5), (fx - 1.1, fy - 0.2, fz + 6.3), 0.05, r2=0.2, n=14); p.bola(mat('farol', [(1, 0.8, 0.5)], luz=((1, 0.7, 0.38), 90)), (fx - 1.1, fy - 0.2, fz + 6.28), 0.075); p.obj('farola'); foco((fx - 1.1, fy - 0.2, fz + 6.2), (fx - 1.3, fy - 0.8, fz), (1, 0.7, 0.4), 900, 110)
# ---- el todoterreno y la patrulla, de espaldas
jx, jy, jg = 2.45, 9.3, 0.10; jeep(en(jx, jy, jg)); dv = V((-S(jg), C(jg), 0)); [foco(V((jx, jy, z0(jx, jy) + 0.78)) + dv * 1.9 + V((dv.y, -dv.x, 0)) * 0.5 * s, V((jx, jy, 0.35)) + dv * 16, (1, 0.84, 0.58), 1500, 42) for s in (-1, 1)]
soldado('eu', 'manoen', 21, M=en(0.42, 5.9, 0.06)); soldado('eu', 'alerta', 22, mochila=0, M=en(2.42, 5.1, 0.34)); soldado('eu', 'manoen', 23, M=en(cx - 1.5, VY - 2.6, 2.5)); soldado('eu', 'alerta', 24, M=en(-0.8, 14.2, -0.25))
# ---- el bosque
ab = [marca(abeto(40 + i, h, pl, dn), 0 if i else 0) for i, (h, pl, dn) in enumerate(((17, 0.34, 1.0), (21, 0.42, 1.0), (13, 0.12, 1.0), (19, 0.55, 0.85), (6.5, 0.04, 1.0)))]; P = [[] for _ in ab]; ya = []
def libre(x, y, r): return all((x - a) ** 2 + (y - b) ** 2 > (r + c) ** 2 for a, b, c in ya[-400:])
for i in range(26000):
    r = 7 * (900 / 7) ** (R.random() ** 0.62); a = R.uniform(-0.72, 0.72); x, y = r * S(a), r * C(a); q = abs(x - float(cam(np.array(y)))); claro = 4.6 + 3.2 * float(sua(4, 16, np.array(y))) * float(1 - sua(26, 60, np.array(y))) + 0.8 * R.random()
    if q < claro and y < 130: continue
    if abs(y - VY - 0.5) < 3.4 and abs(x - cx) < 26: continue
    if math.hypot(x - tx, y - ty) < 5 or (x < cx and y > VY and y < ty and abs((x - 0) - tx * y / ty) < 2.6): continue
    s = 0.95 + 0.01 * r
    if not libre(x, y, s): continue
    ya.append((x, y, s)); chico = q < claro + 3 and R.random() < 0.45; j = 4 if chico else (2 if R.random() < 0.2 else R.choice((0, 1, 3))); P[j].append((x, y, z0(x, y) - 0.1, R.uniform(0, 6.28), R.uniform(0.8, 1.15)))
print('abetos', sum(map(len, P)), flush=True); [siembra(o, q) for o, q in zip(ab, P) if q]
ma = [mata(60 + i, h, 34, c, 0.7, 0.0045) for i, (h, c) in enumerate(((0.36, ((0.10, 0.12, 0.04), (0.15, 0.14, 0.06), (0.19, 0.16, 0.08))), (0.26, ((0.07, 0.10, 0.03), (0.10, 0.12, 0.04), (0.14, 0.12, 0.06))), (0.55, ((0.17, 0.14, 0.07), (0.12, 0.12, 0.05), (0.21, 0.17, 0.09)))))]; [marca(o, 1) for o in ma]; Q = [[], [], []]
for _ in range(5200):
    r = 2.2 * (60 / 2.2) ** R.random(); a = R.uniform(-0.75, 0.75); x, y = r * S(a), r * C(a); q = abs(x - float(cam(np.array(y))))
    if abs(x - 2.45 * min(1, y / 9.3)) < 1.25 and 5.6 < y < 11.4: continue
    if q < 1.35 or (q < 2.0 and R.random() < 0.6) or noise.noise(V((x * 0.3, y * 0.3, 5))) < -0.12: continue
    Q[R.randrange(3)].append((x, y, z0(x, y), R.uniform(0, 6.28), R.uniform(0.6, 1.4) * (1 + r / 70)))
[siembra(o, q) for o, q in zip(ma, Q)]; pr = mat('roca', [(0.14, 0.135, 0.12), (0.09, 0.10, 0.07)], 3, 0.95, 0.7, 24); siembra(piedra(3, pr), [(x, y, z0(x, y), R.uniform(0, 6), R.uniform(0.02, 0.08) if abs(x - float(cam(np.array(y)))) < 1.5 else R.uniform(0.08, 0.4)) for x, y in ((lambda r, a: (r * S(a), r * C(a)))(2 * 25 ** R.random(), R.uniform(-0.7, 0.7)) for _ in range(260))])
# ---- luz: sol bajo filtrado entre los árboles y mucho cielo gris
EL, GI = 9.5, 12; cielo(EL, GI, 0.26, 3.5, 1.4); sol(EL, GI, 3.6, (1.0, 0.76, 0.52), 0.03); camara(CAM, (0.9, 10, 2.15), 31); print('escena', round(time.time() - t0), 's', flush=True)
import os
if not os.environ.get('SOLOLUZ'): saca(OUT + '_sol.exr', W, H, SPP, bruma=480); print('sol', round(time.time() - t0), 's', flush=True)
solo_lamparas(); saca(OUT + '_luz.exr', W // 2, H // 2, max(16, SPP // 2), False); print('luces', round(time.time() - t0), 's', flush=True)
