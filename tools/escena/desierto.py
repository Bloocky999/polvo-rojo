# Escena 1: una avanzada en lo alto, al amanecer, con el valle debajo. blender -b -P no hace falta: python desierto.py salida ancho alto muestras
import sys, time; from entorno import *; from vehiculos import humvee; from soldados import soldado
OUT, W, H, SPP = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]); t0 = time.time(); s = nueva(); Z = Ruido(11); R = random.Random(5)
camino = lambda y: 26 + 62 * np.sin(y / 170 + 0.4) + 34 * np.sin(y / 71 + 2) - y * 0.10
def alto(x, y):
    d = np.hypot(x, y * 0.92); borde = 19 + 3 * Z.fbm(x * 0.06, y * 0.06, 3) - 0.1 * x - 7.5 * np.exp(-((x - 3.5) / 6.5) ** 2); q = y - borde; cae = 82 * (1 - np.exp(-np.maximum(q, 0) / 120)) + 7 * sua(0, 6, q) + 3 * sua(20, 300, q) * (0.5 + Z.fbm(x * 0.012, y * 0.012, 4)); suelo = 0.05 * Z.fbm(x * 0.5, y * 0.5, 4) + 0.018 * Z.fbm(x * 2.4, y * 2.4, 3)
    ang = np.arctan2(x, y); m = sua(1300, 5200, d) * (330 + 620 * sua(-0.05, 0.75, np.abs(ang + 0.24)) + 260 * sua(5000, 12000, d)); mont = m * (Z.cresta(x / 3400 + 3.1, y / 3400 + 1.7, 8, 0.44) - 0.62) * 1.0; lomas = 40 * sua(1300, 2600, d) * (Z.cresta(x / 800, y / 800 + 5, 6) - 0.5); ondas = 4 * sua(120, 420, y) * Z.fbm(x / 230, y / 230, 4)
    return suelo - cae + np.maximum(mont, -40) + lomas + ondas
# tierra: arena, grava y roca según la pendiente, y la pista pintada por distancia
def tierra():
    m = bpy.data.materials.new('terreno'); m.use_nodes = True; t = m.node_tree; N, L = t.nodes, t.links; b = next(x for x in N if x.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = 0.97; geo = N.new('ShaderNodeNewGeometry'); at = N.new('ShaderNodeAttribute'); at.attribute_name = 'pista'
    def ruido(e, d=6, dis=0.0, est=None): v = geo.outputs['Position']; z = N.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value = e; z.inputs['Detail'].default_value = d; z.inputs['Distortion'].default_value = dis; (lambda mp: (L.new(v, mp.inputs[0]), L.new(mp.outputs[0], z.inputs[0])))(N.new('ShaderNodeMapping')) if est is None else (lambda mp: (setattr(mp.inputs['Scale'], 'default_value', est), L.new(v, mp.inputs[0]), L.new(mp.outputs[0], z.inputs[0])))(N.new('ShaderNodeMapping')); return z.outputs[0]
    def rampa(f, P): r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; [e.new(0.5) for _ in range(len(P) - 2)]; [(setattr(e[i], 'position', p), setattr(e[i], 'color', (*c, 1))) for i, (p, c) in enumerate(P)]; L.new(f, r.inputs[0]); return r.outputs[0]
    def mezcla(f, a, c, modo='MIX'): x = N.new('ShaderNodeMixRGB'); x.blend_type = modo; L.new(f, x.inputs[0]) if hasattr(f, 'links') else setattr(x.inputs[0], 'default_value', f); L.new(a, x.inputs[1]) if hasattr(a, 'links') else setattr(x.inputs[1], 'default_value', (*a, 1)); L.new(c, x.inputs[2]) if hasattr(c, 'links') else setattr(x.inputs[2], 'default_value', (*c, 1)); return x.outputs[0]
    arena = rampa(ruido(0.35, 8), [(0.32, (0.30, 0.215, 0.125)), (0.5, (0.36, 0.265, 0.16)), (0.68, (0.25, 0.18, 0.11))]); grano = rampa(ruido(26, 5), [(0.3, (0.55, 0.55, 0.55)), (0.62, (1, 1, 1))]); arena = mezcla(0.75, arena, grano, 'MULTIPLY'); lejos = rampa(ruido(0.006, 9), [(0.35, (0.24, 0.175, 0.11)), (0.55, (0.33, 0.24, 0.15)), (0.7, (0.19, 0.145, 0.095))]); roca = rampa(ruido(0.02, 10, 0.4, (1, 1, 5)), [(0.35, (0.15, 0.115, 0.08)), (0.6, (0.24, 0.18, 0.125))])
    sx = N.new('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Normal'], sx.inputs[0]); pend = rampa(sx.outputs[2], [(0.72, (1, 1, 1)), (0.9, (0, 0, 0))]); ld = N.new('ShaderNodeCameraData'); mr = N.new('ShaderNodeMapRange'); mr.inputs[1].default_value = 60; mr.inputs[2].default_value = 400; L.new(ld.outputs['View Distance'], mr.inputs[0]); c = mezcla(mr.outputs[0], arena, lejos); c = mezcla(pend, c, roca); c = mezcla(at.outputs['Fac'], c, (0.62, 0.49, 0.33)); L.new(c, b.inputs['Base Color'])
    q = N.new('ShaderNodeBump'); q.inputs['Strength'].default_value = 0.8; q.inputs['Distance'].default_value = 0.03; L.new(ruido(9, 9), q.inputs['Height']); q2 = N.new('ShaderNodeBump'); q2.inputs['Strength'].default_value = 0.7; q2.inputs['Distance'].default_value = 5; L.new(ruido(0.03, 9), q2.inputs['Height']); L.new(q.outputs[0], q2.inputs['Normal']); L.new(q2.outputs[0], b.inputs['Normal']); return m
CAM = (0.0, 0.0, 2.25); te = abanico(alto, tierra(), 0.6, 30000, 1500 if W > 1000 else 800, 0.86, 1300 if W > 1000 else 700); co = np.empty(len(te.data.vertices) * 3, np.float32); te.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
an = 3.4 + 0.006 * co[:, 1]; dp = np.abs(co[:, 0] - camino(co[:, 1])); pi = (1 - sua(an * 0.8, an * 1.5, dp)) * sua(24, 60, co[:, 1]) * (1 - sua(2600, 3600, co[:, 1])); a = te.data.attributes.new('pista', 'FLOAT', 'POINT'); a.data.foreach_set('value', pi.astype(np.float32) * 0.85); z0 = lambda x, y: float(alto(np.array([x]), np.array([y]))[0])
# ---- el parapeto, con quien vigila
sacos([(1.05, 5.35, 0), (3.1, 4.75, 0), (5.9, 5.0, 0)], 8, 3); 
soldado('us', 'apoyado', 1, mochila=0, M=Matrix.Translation((2.25, 4.32, z0(2.25, 4.32))) @ Matrix.Rotation(0.22, 4, 'Z')); soldado('us', 'alerta', 2, mochila=1, M=Matrix.Translation((0.5, 4.75, z0(0.5, 4.75))) @ Matrix.Rotation(0.12, 4, 'Z'))
md = madera(); p = Pieza(); post = [(1.35, 5.75, 2.75), (1.15, 0.6, 3.1), (6.6, 5.6, 2.65), (6.4, 0.4, 3.0)]; [p.cil(md, (x, y, -0.1), (x + 0.03, y, h), 0.045, n=8) for x, y, h in post]; p.obj('postes')
def toldo(u, v): a = V(post[0]).lerp(V(post[2]), u); b = V(post[1]).lerp(V(post[3]), u); q = a.lerp(b, v); return q + V((0.04 * S(u * 9), 0.05 * S(v * 8), -0.42 * math.sin(PI * u) * (0.35 + 0.65 * math.sin(PI * v)) + 0.05 * S(u * 17 + v * 11)))
marca(red_camo(lambda u, v: toldo(u, v), 2, nr=17000, tm=0.44), 2)
def cola(u, v): a = toldo(u, 0) + V((0, 0.02, 0)); return a + V((0.05 * S(u * 20 + v * 4), 0.1 * v, -v * (0.28 + 0.16 * S(u * 13) + 0.1 * S(u * 31))))
marca(red_camo(cola, 3, nr=5200, tm=0.42), 1)
cajas(Matrix.Translation((5.0, 3.1, 0.0)) @ Matrix.Rotation(-0.3, 4, 'Z')); q = Pieza(); lm = mat('lampara', [(0.9, 0.7, 0.4)], luz=((1, 0.62, 0.26), 55)); q.cil(mat('negro', [(0.02, 0.02, 0.02)]), (4.98, 3.12, 0.68), (4.98, 3.12, 0.74), 0.06); q.cil(lm, (4.98, 3.12, 0.74), (4.98, 3.12, 0.86), 0.035); q.cil(mat('negro', [(0.02, 0.02, 0.02)]), (4.98, 3.12, 0.86), (4.98, 3.12, 0.9), 0.055); q.obj('farol'); lampara((4.98, 3.12, 0.83), (1, 0.6, 0.25), 26)
# ---- lo de más allá: HESCO, Humvee, torre, antena y tiendas
hesco(8, Matrix.Translation((-14.2, 13.5, z0(-10, 14))) @ Matrix.Rotation(0.26, 4, 'Z'), 1.5); hesco(5, Matrix.Translation((-14.6, 7.6, 0)) @ Matrix.Rotation(1.36, 4, 'Z'), 1.5, 3)
hx, hy = -3.6, 12.4; hm = Matrix.Translation((hx, hy, z0(hx, hy) - 0.01)) @ Matrix.Rotation(-0.95, 4, 'Z'); humvee(hm); soldado('us', 'artillero', 9, mochila=0, M=hm @ Matrix.Translation((0, -0.30, 1.10))); d = V((C(-0.95 + PI / 2), S(-0.95 + PI / 2), 0)); [foco(V((hx, hy, 0.9)) + d * 2.3 + V((-d.y, d.x, 0)) * 0.78 * k, V((hx, hy, 0.2)) + d * 14, (1, 0.8, 0.5), 900) for k in (-1, 1)]
soldado('us', 'manoen', 4, mochila=0, M=Matrix.Translation((-1.0, 12.0, z0(-1.0, 12.0))) @ Matrix.Rotation(0.9, 4, 'Z')); soldado('us', 'alerta', 5, mochila=1, M=Matrix.Translation((-5.9, 10.4, z0(-5.9, 10.4))) @ Matrix.Rotation(-0.8, 4, 'Z'))
torre(Matrix.Translation((-10.2, 18.6, z0(-10.2, 18.6))) @ Matrix.Rotation(0.3, 4, 'Z'), 3.9, 1); soldado('us', 'manoen', 6, mochila=0, M=Matrix.Translation((-10.0, 18.9, z0(-10.2, 18.6) + 3.93)) @ Matrix.Rotation(-0.35, 4, 'Z')); mastil(Matrix.Translation((-15.2, 21, z0(-14, 21))), 10); lampara((-10.2, 18.6, z0(-10.2, 18.6) + 5.8), (1, 0.6, 0.28), 30)
rj = mat('baliza', [(0.4, 0.02, 0.01)], luz=((1, 0.06, 0.03), 260)); q = Pieza(); q.bola(rj, (-15.2, 21, z0(-14, 21) + 12), 0.05); q.obj('baliza'); bidones(Matrix.Translation((-7.4, 12.6, z0(-7.4, 12.6)))); cajas(Matrix.Translation((-6.2, 13.2, z0(-6.2, 13.2))) @ Matrix.Rotation(0.5, 4, 'Z'), 3)
# ---- piedras y matas secas
ro = mat('roca', [(0.30, 0.225, 0.14), (0.22, 0.165, 0.105)], 3, 0.96, 0.7, 24); Pk = []
for _ in range(5200):
    r = 0.9 * (170 / 0.9) ** (R.random() ** 0.8); a = R.uniform(-0.85, 0.85); x, y = r * S(a), r * C(a); g = R.random(); Pk.append((x, y, g))
A = np.array(Pk); zz = alto(A[:, 0], A[:, 1]); tam = 0.012 * np.hypot(A[:, 0], A[:, 1]) ** 0.55 * (0.4 + 2.6 * A[:, 2] ** 5)
for k in range(3): i = np.arange(len(A)) % 3 == k; siembra(piedra(k + 1, ro, 1.0), np.stack([A[i, 0], A[i, 1], zz[i], A[i, 2] * 90, tam[i] * 1.0], 1))
B = []; 
for _ in range(900):
    r = 2.6 * (95 / 2.6) ** R.random(); a = R.uniform(-0.85, 0.85); x, y = r * S(a), r * C(a)
    if noise.noise(V((x * 0.16, y * 0.16, 7))) < 0.02 or (0.7 < x < 6.6 and 2 < y < 6): continue
    B.append((x, y, z0(x, y), R.uniform(0, 6.28), R.uniform(0.6, 1.5) * (1 + r / 90)))
for k in range(2): o = mata(k + 20, 0.34, 38, ((0.33, 0.26, 0.13), (0.25, 0.20, 0.10), (0.21, 0.20, 0.10)), 0.9, 0.0035); marca(o, 1); siembra(o, B[k::2])
# ---- el pueblo, junto a la pista, con alguna ventana encendida
ad = mat('adobe', [(0.44, 0.34, 0.23), (0.55, 0.44, 0.31), (0.36, 0.275, 0.185)], 0.05, 0.96, coord='Object'); vn = mat('ventana', [(1, 0.6, 0.25)], luz=((1, 0.58, 0.22), 14)); os = mat('hueco', [(0.03, 0.025, 0.02)]); p = Pieza(); vg = mat('huerta', [(0.055, 0.07, 0.03), (0.085, 0.095, 0.045)], 0.4, 0.95); ar = Pieza()
for (cy, n, an) in ((590, 58, 75), (980, 90, 140), (1900, 70, 240)):
    for i in range(n):
        y = cy + R.gauss(0, an * 0.55); x = float(camino(np.array(y))) + R.choice((-1, 1)) * (9 + abs(R.gauss(0, an * 0.42))); w, d, h = R.uniform(6, 12), R.uniform(6, 11), R.choice((3.3, 3.3, 3.6, 6.4)); z = z0(x, y); g = R.uniform(-0.25, 0.25); p.caja(ad, (x, y, z + h / 2 - 0.6), (w, d, h + 1.2), rot=(0, 0, g), bisel=0.12); p.caja(ad, (x, y, z + h + 0.12), (w - 0.5, d - 0.5, 0.05), rot=(0, 0, g), bisel=0)
        for q in range(3): u = (q - 1) * w * 0.28; f = V((x + u * C(g) + d * 0.505 * S(g), y + u * S(g) - d * 0.505 * C(g), z + 1.6 + (3 if h > 5 and R.random() < 0.5 else 0))); p.caja(vn if R.random() < 0.15 else os, f, (0.9, 0.12, 1.1), rot=(0, 0, g), bisel=0)
        if R.random() < 0.6: p.caja(ad, (x + w * 0.9, y - d * 0.3, z + 0.7), (w * 0.8, 0.4, 2.2), rot=(0, 0, g), bisel=0.05)
    for i in range(int(n * 2.4)): y = cy + R.gauss(0, an * 0.8); x = float(camino(np.array(y))) + R.gauss(0, an * 0.7) + 14; z = z0(x, y); r = R.uniform(1.0, 2.1); [ar.bola(vg, (x + R.gauss(0, r * 0.75), y + R.gauss(0, r * 0.75), z + r * R.uniform(0.7, 1.9)), r * R.uniform(0.55, 1.0), (1, 1, 0.85), n=8) for _ in range(6)]
p.obj('pueblo', liso=False); ar = ar.obj('huertas')
for v in ar.data.vertices: v.co += V((noise.noise(v.co * 1.7), noise.noise(v.co * 1.7 + V((9, 0, 0))), noise.noise(v.co * 1.7 + V((0, 9, 0))))) * 0.55
marca(ar, 1)
# ---- luz: el sol acaba de salir por detrás de las sierras, algo a la izquierda
EL, GI = 7.5, -15; cielo(EL, GI, 0.23, 2.2, 1.2); sol(EL, GI, 5.2, (1.0, 0.62, 0.34), 0.012); camara(CAM, (0.2, 10, 1.72), 29); print('escena', round(time.time() - t0), 's', flush=True)
import os
if not os.environ.get('SOLOLUZ'): saca(OUT + '_sol.exr', W, H, SPP); print('sol', round(time.time() - t0), 's', flush=True)
solo_lamparas(); saca(OUT + '_luz.exr', W // 2, H // 2, max(16, SPP // 2), False); print('luces', round(time.time() - t0), 's', flush=True)
