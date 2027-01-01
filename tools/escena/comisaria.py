# La sala de la unidad: lo que se ve al entrar en Operaciones. Una sola sala con tres decoraciones (swat, gsg9, geo).
# python comisaria.py unidad salida ancho alto muestras   → salida.png, salida.json (dónde queda cada cosa en la imagen) y salida_zonas.png
import sys, json, time, random; from entorno import *; import soldados; from soldados import soldado
U, OUT, W, H, SPP = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]); t0 = time.time(); s = nueva(); R = random.Random(4); MT = Matrix.Translation; RZ = lambda a: Matrix.Rotation(a, 4, 'Z')
K = {'swat': dict(uni=(0.085, 0.092, 0.052), eq=(0.045, 0.05, 0.028), cas=(0.018, 0.018, 0.02), fr=(0.045, 0.06, 0.085), txt='POLICE', gran='SWAT', ban=None, sub='METROPOLITAN DIVISION'),
     'gsg9': dict(uni=(0.060, 0.078, 0.090), eq=(0.040, 0.050, 0.046), cas=(0.045, 0.052, 0.048), fr=(0.055, 0.085, 0.080), txt='POLIZEI', gran='GSG 9', ban=[(0.01, 0.01, 0.01), (0.55, 0.02, 0.02), (0.75, 0.50, 0.02)], sub='DER BUNDESPOLIZEI'),
     'geo': dict(uni=(0.016, 0.017, 0.021), eq=(0.012, 0.013, 0.016), cas=(0.012, 0.012, 0.014), fr=(0.085, 0.055, 0.045), txt='POLICÍA', gran='GEO', ban=[(0.55, 0.02, 0.03), (0.80, 0.52, 0.03), (0.55, 0.02, 0.03)], sub='CUERPO NACIONAL DE POLICÍA')}[U]
o2 = lambda c, k: tuple(min(1, v * k) for v in c)
soldados.pal2 = lambda k: dict(tela=mat('teU', [K['uni'], o2(K['uni'], 1.35)], 5, 0.95, 0.3, 120), eq=mat('eqU', [K['eq'], o2(K['eq'], 1.5)], 9, 0.85, 0.35, 90), cin=mat('ciU', [o2(K['eq'], 0.8), o2(K['eq'], 1.3)], 40, 0.9), bota=mat('boU', [(0.014, 0.013, 0.012), (0.03, 0.028, 0.026)], 12, 0.5, 0.3), sue=mat('suU', [(0.012, 0.012, 0.012)], rug=0.8), gua=mat('guU', [(0.02, 0.02, 0.02)], rug=0.8))
if U != 'swat': mat('piel2', [(0.018, 0.018, 0.02), (0.028, 0.028, 0.03)], 30, 0.95, 0.3, 200)
Z = {} # objeto → zona
def z(o, n):
    for q in (o if isinstance(o, (list, tuple)) else [o]): Z[q.name] = n
    return o
# ---------------------------------------------------------------- materiales
pared = mat('pared', [(0.40, 0.395, 0.37), (0.46, 0.455, 0.43)], 1.2, 0.9, 0.12, 160); franja = mat('franja', [K['fr'], o2(K['fr'], 1.25)], 2, 0.7, 0.08, 160); suelo = mat('suelo', [(0.135, 0.133, 0.125), (0.19, 0.187, 0.175), (0.105, 0.103, 0.098)], 1.6, 0.34, 0.05, 30); techo = mat('techo', [(0.52, 0.52, 0.50)], rug=0.95, bump=0.5, besc=120)
gris = mat('chapa', [(0.16, 0.175, 0.18), (0.20, 0.215, 0.22)], 3, 0.45, 0.05, 40, metal=0.3); oscu = mat('oscuro', [(0.03, 0.031, 0.033)], rug=0.6); mad = mat('tabla', [(0.24, 0.155, 0.085), (0.18, 0.11, 0.058), (0.29, 0.19, 0.11)], 2.5, 0.5, 0.12, 30, dist=2.5); corcho = mat('corcho', [(0.36, 0.225, 0.12), (0.27, 0.16, 0.08), (0.43, 0.29, 0.17)], 60, 0.95, 0.4, 200)
acero = mat('acero2', [(0.32, 0.33, 0.34)], rug=0.35, metal=0.9); papel = mat('papel', [(0.72, 0.70, 0.64)], rug=0.95); carp = mat('carpeta', [(0.52, 0.36, 0.17), (0.46, 0.31, 0.14)], 6, 0.85); rojo = mat('rojo', [(0.45, 0.025, 0.02)], rug=0.45); tubo = mat('tubo', [(1, 1, 1)], luz=((0.92, 0.97, 1.0), 11)); tela = mat('telan', [(0.035, 0.037, 0.04)], rug=0.95, bump=0.3); amar = mat('amar', [(0.75, 0.48, 0.03)], rug=0.6); pant = mat('pant', [(0.02, 0.03, 0.035)], luz=((0.25, 0.55, 0.75), 1.6), rug=0.3)
X0, X1, Y0, Y1, ALT = -4.6, 4.6, -3.4, 8.0, 3.35
# ---------------------------------------------------------------- la sala
p = Pieza(); p.caja(suelo, (0, 2.3, -0.05), (9.4, 11.6, 0.1), bisel=0); p.caja(techo, (0, 2.3, ALT + 0.05), (9.4, 11.6, 0.1), bisel=0)
for c, d in (((0, Y1 + 0.1, ALT / 2), (9.4, 0.2, ALT)), ((X0 - 0.1, 2.3, ALT / 2), (0.2, 11.6, ALT)), ((X1 + 0.1, 2.3, ALT / 2), (0.2, 11.6, ALT))): p.caja(pared, c, d, bisel=0)
p.caja(franja, (0, Y1 - 0.006, 0.56), (9.2, 0.02, 1.12), bisel=0); p.caja(franja, (X0 + 0.006, 2.3, 0.56), (0.02, 11.4, 1.12), bisel=0); p.caja(franja, (X1 - 0.006, 2.3, 0.56), (0.02, 11.4, 1.12), bisel=0); p.caja(oscu, (0, Y1 - 0.02, 0.06), (9.2, 0.03, 0.12), bisel=0.004); p.caja(oscu, (X0 + 0.02, 2.3, 0.06), (0.03, 11.4, 0.12), bisel=0.004); p.caja(oscu, (X1 - 0.02, 2.3, 0.06), (0.03, 11.4, 0.12), bisel=0.004)
for x in [i * 0.6 - 4.5 for i in range(16)]: p.caja(gris, (x, 2.3, ALT - 0.004), (0.022, 11.4, 0.012), bisel=0)
for y in [i * 0.6 - 3.3 for i in range(20)]: p.caja(gris, (0, y, ALT - 0.004), (9.2, 0.022, 0.012), bisel=0)
p.obj('sala')
q = Pieza()
for x, y in ((-2.4, 1.5), (2.4, 1.5), (-2.4, 5.1), (2.4, 5.1), (0, 3.3)): q.caja(tubo, (x, y, ALT - 0.02), (1.16, 0.28, 0.02), bisel=0.004); q.caja(gris, (x, y, ALT - 0.012), (1.24, 0.36, 0.03), bisel=0.006)
q.obj('tubos'); q = Pieza(); q.tubo(acero, [(X0 + 0.25, -3, 3.1), (X0 + 0.25, 7.7, 3.1)], 0.045, 12); q.tubo(rojo, [(X0 + 0.42, -3, 3.17), (X0 + 0.42, 7.7, 3.17)], 0.03, 12); q.caja(gris, (X1 - 0.45, 2.3, 3.08), (0.5, 11.3, 0.3), bisel=0.02); [q.caja(oscu, (X1 - 0.72, y, 3.08), (0.05, 0.6, 0.18), bisel=0.01) for y in (1.5, 4.5, 7)]; q.obj('tubos_techo')
# ---------------------------------------------------------------- tableros de la pared del fondo
def marco(p, x0, x1, z0, z1, m, e=0.05, y=Y1 - 0.02):
    for a, b, c, d in ((x0 - e, x1 + e, z1, z1 + e), (x0 - e, x1 + e, z0 - e, z0), (x0 - e, x0, z0, z1), (x1, x1 + e, z0, z1)): p.caja(m, ((a + b) / 2, y - 0.02, (c + d) / 2), (b - a, 0.05, d - c), bisel=0.008)
CQ = (-4.15, -1.55, 1.42, 2.95); PQ = (-1.15, 1.55, 1.42, 2.95); p = Pieza(); p.caja(corcho, ((CQ[0] + CQ[1]) / 2, Y1 - 0.02, (CQ[2] + CQ[3]) / 2), (CQ[1] - CQ[0], 0.03, CQ[3] - CQ[2]), bisel=0); marco(p, *CQ, mad); z(p.obj('corcho'), 'casos')
p = Pieza(); piz = mat('pizarra', [(0.62, 0.64, 0.64)], rug=0.22); p.caja(piz, ((PQ[0] + PQ[1]) / 2, Y1 - 0.02, (PQ[2] + PQ[3]) / 2), (PQ[1] - PQ[0], 0.03, PQ[3] - PQ[2]), bisel=0); marco(p, *PQ, acero, 0.035); p.caja(acero, (0.2, Y1 - 0.09, PQ[2] - 0.05), (1.5, 0.12, 0.02), bisel=0.005)
for i, c in enumerate(((0.5, 0.02, 0.02), (0.02, 0.05, 0.4), (0.02, 0.02, 0.02), (0.02, 0.3, 0.06))): p.cil(mat(f'rot{i}', [c], rug=0.4), (-0.1 + i * 0.17, Y1 - 0.1, PQ[2] - 0.03), (0.03 + i * 0.17, Y1 - 0.09, PQ[2] - 0.03), 0.01, n=10)
p.caja(oscu, (0.75, Y1 - 0.1, PQ[2] - 0.02), (0.14, 0.05, 0.035), bisel=0.008); z(p.obj('pizarra'), 'plan')
# focos sobre los tableros
p = Pieza()
for x in (-3.5, -2.2, -0.5, 0.9): p.tubo(oscu, [(x, Y1 - 0.02, 3.18), (x, Y1 - 0.4, 3.22)], 0.012, 8); p.cil(oscu, (x, Y1 - 0.44, 3.26), (x, Y1 - 0.34, 3.12), 0.035, 0.055, n=16); foco((x, Y1 - 0.42, 3.16), (x, Y1, 2.1), (1, 0.86, 0.66), 26, 78, 0.05)
p.obj('aplicadores')
# ---------------------------------------------------------------- la puerta del garaje
DX0, DX1, DZ = 1.98, 4.42, 2.55; p = Pieza(); per = mat('persiana', [(0.19, 0.205, 0.205), (0.155, 0.168, 0.168)], 5, 0.5, 0.06, 30, metal=0.4)
for i in range(26): p.cil(per, (DX0, Y1 - 0.03, 0.06 + i * 0.098), (DX1, Y1 - 0.03, 0.06 + i * 0.098), 0.05, n=12)
for x in (DX0 - 0.07, DX1 + 0.07): p.caja(amar, (x, Y1 - 0.05, DZ / 2), (0.13, 0.1, DZ), bisel=0.012); [p.caja(oscu, (x, Y1 - 0.103, 0.16 + k * 0.42), (0.135, 0.006, 0.15), rot=(0, 0.6, 0), bisel=0) for k in range(6)]
p.caja(gris, ((DX0 + DX1) / 2, Y1 - 0.14, DZ + 0.16), (DX1 - DX0 + 0.3, 0.3, 0.34), bisel=0.02); ver = mat('verde', [(0.02, 0.3, 0.1)], luz=((0.05, 0.9, 0.3), 2.2)); p.caja(oscu, ((DX0 + DX1) / 2, Y1 - 0.31, DZ + 0.17), (0.66, 0.03, 0.22), bisel=0.006); p.caja(ver, ((DX0 + DX1) / 2, Y1 - 0.33, DZ + 0.17), (0.6, 0.012, 0.17), bisel=0.004)
p.caja(gris, (DX0 - 0.3, Y1 - 0.05, 1.35), (0.15, 0.08, 0.24), bisel=0.012); p.cil(mat('bver', [(0.03, 0.4, 0.08)], luz=((0.05, 0.8, 0.2), 1.2)), (DX0 - 0.3, Y1 - 0.08, 1.41), (DX0 - 0.3, Y1 - 0.11, 1.41), 0.026, n=18); p.cil(rojo, (DX0 - 0.3, Y1 - 0.08, 1.30), (DX0 - 0.3, Y1 - 0.11, 1.30), 0.026, n=18); z(p.obj('persiana'), 'puerta')
q = Pieza(); [q.caja(amar, ((DX0 + DX1) / 2, 7.35 - k * 0.16 + 0.0, 0.003), (DX1 - DX0, 0.05, 0.004), bisel=0) for k in (0, 5)]; q.obj('rayas'); lampara(((DX0 + DX1) / 2, Y1 - 0.5, DZ - 0.1), (0.3, 1, 0.5), 3.5, 0.15)
# ---------------------------------------------------------------- taquillas: pared izquierda, al fondo
p = Pieza(); cl = []
for i in range(6):
    y = 3.95 + i * 0.62; ab = i == 2; p.caja(oscu, (X0 + 0.27, y + 0.3, 1.02), (0.5, 0.58, 1.9), bisel=0.006); [p.caja(gris, c, d, bisel=0.006) for c, d in (((X0 + 0.27, y + 0.3, 1.99), (0.54, 0.62, 0.04)), ((X0 + 0.27, y + 0.3, 0.06), (0.54, 0.62, 0.12)), ((X0 + 0.27, y + 0.005, 1.02), (0.54, 0.02, 1.96)), ((X0 + 0.27, y + 0.605, 1.02), (0.54, 0.02, 1.96)))]
    if not ab: p.caja(gris, (X0 + 0.545, y + 0.305, 1.02), (0.022, 0.57, 1.84), bisel=0.008); [p.caja(oscu, (X0 + 0.557, y + 0.305, zz), (0.006, 0.26, 0.012), bisel=0) for zz in (1.66, 1.70, 1.74, 1.78)]; p.caja(acero, (X0 + 0.567, y + 0.52, 1.05), (0.025, 0.035, 0.14), bisel=0.006); p.caja(papel, (X0 + 0.558, y + 0.305, 1.54), (0.004, 0.17, 0.05), bisel=0)
    else: p.caja(gris, (X0 + 0.80, y - 0.13, 1.02), (0.022, 0.57, 1.84), rot=(0, 0, 0.95), bisel=0.008)
p.obj('taq'); z([bpy.data.objects['taq']], 'taquilla')
# dentro de la abierta: chaleco, casco y el fusil
q = Pieza(); y = 3.95 + 2 * 0.62 + 0.3; eq = soldados.pal2('us')['eq']; q.caja(eq, (X0 + 0.34, y, 1.22), (0.16, 0.36, 0.46), bisel=0.05, seg=4); [q.caja(eq, (X0 + 0.44, y + d, 1.12), (0.06, 0.09, 0.15), bisel=0.015) for d in (-0.11, 0, 0.11)]; q.bola(mat('casU', [K['cas'], o2(K['cas'], 1.5)], 12, 0.6, 0.1), (X0 + 0.33, y, 1.66), 0.15, (1.05, 0.85, 0.8)); lampara((X0 + 0.62, y + 0.05, 1.9), (1, 0.85, 0.62), 5, 0.03); z(q.obj('dentro'), 'taquilla')
f = Chapa() if 'Chapa' in globals() else Pieza(); fq = MT((X0 + 0.44, y + 0.2, 0.55)) @ Matrix.Rotation(PI / 2, 4, 'X') @ RZ(PI / 2); soldados.fusil(f, 0, fq); z(f.obj('fus0'), 'taquilla')
b = Pieza(); b.caja(mad, (X0 + 1.05, 5.7, 0.43), (0.36, 2.6, 0.05), bisel=0.012); [b.caja(acero, (X0 + 1.05, yy, 0.2), (0.3, 0.05, 0.4), bisel=0.01) for yy in (4.7, 6.7)]; b.caja(tela, (X0 + 1.05, 6.35, 0.58), (0.34, 0.62, 0.26), bisel=0.09, seg=4); b.caja(oscu, (X0 + 1.05, 6.35, 0.72), (0.05, 0.44, 0.03), bisel=0.01); z(b.obj('banco'), 'taquilla')
# ---------------------------------------------------------------- estantería, escudo y ariete: derecha
p = Pieza(); [p.caja(acero, (X1 - 0.3, yy, 1.0), (0.5, 0.04, 2.0), bisel=0.006) for yy in (4.3, 6.3)]; [p.caja(acero, (X1 - 0.3, 5.3, zz), (0.5, 2.0, 0.03), bisel=0.006) for zz in (0.25, 0.8, 1.35, 1.95)]
for zz, n in ((0.27, 3), (0.82, 4), (1.37, 4), (1.97, 3)):
    yy = 4.45
    for i in range(n): d = R.uniform(0.3, 0.44); m = R.choice([oscu, tela, mat('verdec', [(0.06, 0.075, 0.045)], rug=0.7), gris]); h = R.uniform(0.2, 0.36); p.caja(m, (X1 - 0.3, yy + d / 2, zz + h / 2), (0.38, d - 0.05, h), bisel=0.02); p.caja(papel, (X1 - 0.495, yy + d / 2, zz + h * 0.6), (0.004, 0.1, 0.05), bisel=0); yy += d + 0.05
p.obj('estante'); q = Pieza(); q.caja(oscu, (X1 - 0.5, 3.55, 0.62), (0.05, 0.56, 1.05), rot=(0, 0.16, 0), bisel=0.06, seg=4); q.caja(mat('visor', [(0.10, 0.14, 0.15)], rug=0.1), (X1 - 0.49, 3.55, 0.93), (0.06, 0.34, 0.12), rot=(0, 0.16, 0), bisel=0.01); q.obj('escudo'); q = Pieza(); q.cil(oscu, (X1 - 0.35, 2.3, 0.1), (X1 - 0.6, 3.1, 0.1), 0.08, n=20); q.tubo(acero, [(X1 - 0.42, 2.5, 0.18), (X1 - 0.42, 2.5, 0.3), (X1 - 0.5, 2.8, 0.3), (X1 - 0.5, 2.8, 0.18)], 0.014, 8); q.obj('ariete')
# ---------------------------------------------------------------- emblema, bandera y reloj
def texto(t, tam, M, m, alto=0.006, n='texto'):
    c = bpy.data.curves.new(n, 'FONT'); c.body = t; c.size = tam; c.extrude = alto; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.space_character = 1.06
    for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSansNarrow-Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'):
        try: c.font = bpy.data.fonts.load(f); break
        except Exception: pass
    o = liga(bpy.data.objects.new(n, c)); o.matrix_world = M; c.materials.append(m); return o
cla = mat('claro', [(0.60, 0.60, 0.57)], rug=0.8); texto(K['gran'], 0.30, MT((0.2, Y1 - 0.02, 1.0 - 0.20)) @ Matrix.Rotation(PI / 2, 4, 'X'), cla); texto(K['sub'], 0.085, MT((0.2, Y1 - 0.02, 0.56)) @ Matrix.Rotation(PI / 2, 4, 'X'), cla); texto('SALIDA' if U == 'geo' else 'EXIT' if U == 'swat' else 'AUSGANG', 0.11, MT(((DX0 + DX1) / 2, Y1 - 0.338, DZ + 0.17)) @ Matrix.Rotation(PI / 2, 4, 'X'), mat('bl2', [(0.9, 1, 0.9)], luz=((0.8, 1, 0.85), 2.5)))
def ondea(u, v): return V((0, 0.05 * S(u * 11) + 0.03 * S(u * 23 + v), 0))
ba = Pieza(); ba.cil(mat('laton', [(0.55, 0.38, 0.12)], rug=0.3, metal=0.9), (X1 - 0.75, 7.55, 0), (X1 - 0.75, 7.55, 2.7), 0.014, n=10) if False else None
P0 = (X1 - 0.02, 2.55); fb = Pieza()
if K['ban']:
    for i, c in enumerate(K['ban']): hz = [0.25, 0.5, 0.25] if U == 'geo' else [1 / 3] * 3; zt = 3.02 - sum(hz[:i]) * 0.9; fb.caja(mat(f'ban{i}', [c], rug=0.9), (X0 + 0.02, 5.3, zt - hz[i] * 0.45), (0.012, 1.4, hz[i] * 0.9), bisel=0)
else:
    for i in range(13): fb.caja(mat('bR', [(0.42, 0.02, 0.03)], rug=0.9) if i % 2 == 0 else mat('bB', [(0.72, 0.71, 0.68)], rug=0.9), (X0 + 0.02, 5.3, 3.02 - (i + 0.5) * 0.9 / 13), (0.012, 1.5, 0.9 / 13), bisel=0)
    fb.caja(mat('bA', [(0.015, 0.03, 0.14)], rug=0.9), (X0 + 0.028, 4.55 + 0.3, 3.02 - 0.9 * 7 / 26), (0.012, 0.6, 0.9 * 7 / 13), bisel=0); [fb.bola(mat('bB', [(0.72, 0.71, 0.68)]), (X0 + 0.035, 4.60 + a * 0.1, 2.97 - b_ * 0.088), 0.014, (0.3, 1, 1), n=8) for a in range(6) for b_ in range(5)]
fb.obj('bandera'); r = Pieza(); r.cil(oscu, (1.77, Y1 - 0.05, 3.02), (1.77, Y1 - 0.0, 3.02), 0.155, n=36); r.cil(papel, (1.77, Y1 - 0.056, 3.02), (1.77, Y1 - 0.04, 3.02), 0.14, n=36); r.caja(oscu, (1.77, Y1 - 0.06, 3.06), (0.01, 0.004, 0.085), bisel=0); r.caja(oscu, (1.80, Y1 - 0.06, 3.0), (0.07, 0.004, 0.012), rot=(0, 0.5, 0), bisel=0); r.obj('reloj')
p = Pieza()
for (x, zz, w, h_) in ((-4.44, 1.25, 0.18, 0.26), (1.72, 1.9, 0.2, 0.3), (1.72, 1.5, 0.2, 0.26)): p.caja(papel, (x if x > 0 else -1.35, Y1 - 0.006, zz), (w, 0.006, h_), bisel=0); p.caja(R.choice([rojo, franja, oscu]), (x if x > 0 else -1.35, Y1 - 0.011, zz + h_ * 0.32), (w * 0.84, 0.004, h_ * 0.2), bisel=0); [p.caja(gris, (x if x > 0 else -1.35, Y1 - 0.011, zz + h_ * (0.1 - k * 0.11)), (w * 0.8, 0.004, 0.008), bisel=0) for k in range(4)]
p.caja(gris, (X1 - 0.33, 7.35, 0.45), (0.6, 0.9, 0.9), bisel=0.015); p.caja(oscu, (X1 - 0.33, 7.15, 1.07), (0.26, 0.24, 0.34), bisel=0.03); p.cil(mat('jarra', [(0.05, 0.03, 0.02)], rug=0.1), (X1 - 0.42, 7.15, 0.92), (X1 - 0.42, 7.15, 1.04), 0.06, 0.05, n=20); [p.cil(papel, (X1 - 0.35, 7.5 + k * 0.1, 0.9), (X1 - 0.35, 7.5 + k * 0.1, 1.06 - k * 0.04), 0.03, 0.038, n=14) for k in range(2)]
for x, y, a in ((-3.1, 2.6, 0.7), (3.0, 1.9, -0.5)): # taburetes
    p.cil(tela, (x, y, 0.60), (x, y, 0.66), 0.19, n=28); p.cil(acero, (x, y, 0.1), (x, y, 0.6), 0.025, n=12); [p.tubo(acero, [(x, y, 0.13), (x + 0.24 * C(a + k * PI / 2), y + 0.24 * S(a + k * PI / 2), 0.03)], 0.016, 8) for k in range(4)]
p.cil(gris, (-1.9, 7.55, 0), (-1.9, 7.55, 0.42), 0.13, 0.16, n=24); p.tubo(oscu, [(1.3, 7.9, 0.02), (0.6, 7.2, 0.01), (-0.3, 7.5, 0.01), (-1.2, 7.3, 0.01), (-1.35, 7.9, 0.02)], 0.009, 6); p.obj('trastos')
# ---------------------------------------------------------------- la mesa, con la carpeta, el teléfono, radios y cafés
MX, MY, MZ = 0.05, 2.15, 0.86; p = Pieza(); p.caja(mad, (MX, MY, MZ - 0.025), (2.7, 1.3, 0.05), bisel=0.012); [p.caja(oscu, (MX + a * 1.18, MY + b_ * 0.5, (MZ - 0.05) / 2), (0.07, 0.07, MZ - 0.05), bisel=0.01) for a in (-1, 1) for b_ in (-1, 1)]; p.caja(oscu, (MX, MY, MZ - 0.09), (2.4, 1.05, 0.06), bisel=0.01); z(p.obj('mesa'), 'caso')
p = Pieza(); cq = MT((MX - 0.12, MY - 0.16, MZ)) @ RZ(0.10); cj = lambda m, c, d, g=0, b=0: p.caja(m, cq @ V(c), d, rot=(0, 0, 0.10 + g), bisel=b)
cj(carp, (-0.235, 0, 0.004), (0.46, 0.33, 0.006), 0, 0.002); cj(carp, (0.235, 0, 0.004), (0.46, 0.33, 0.006), 0, 0.002); [cj(papel, (-0.235 + R.uniform(-0.01, 0.01), R.uniform(-0.01, 0.01), 0.009 + i * 0.0016), (0.40, 0.285, 0.0013), R.uniform(-0.05, 0.05)) for i in range(5)]; [cj(papel, (0.235 + R.uniform(-0.01, 0.01), R.uniform(-0.01, 0.01), 0.009 + i * 0.0016), (0.40, 0.285, 0.0013), R.uniform(-0.05, 0.05)) for i in range(4)]
z(p.obj('expediente'), 'caso'); EXP = [cq @ V(c) for c in ((-0.435, 0.142, 0.018), (-0.035, 0.142, 0.018), (-0.035, -0.142, 0.018), (-0.435, -0.142, 0.018))], [cq @ V(c) for c in ((0.035, 0.142, 0.018), (0.435, 0.142, 0.018), (0.435, -0.142, 0.018), (0.035, -0.142, 0.018))]
p = Pieza(); tq = MT((MX + 0.86, MY - 0.24, MZ)) @ RZ(-0.3); tj = lambda m, c, d, rr=(0, 0, 0), b=0.01: p.caja(m, tq @ V(c), d, rot=(rr[0], rr[1], rr[2] - 0.3), bisel=b, seg=3); tj(oscu, (0, 0, 0.03), (0.21, 0.23, 0.055), (0.12, 0, 0), 0.02); tj(oscu, (-0.065, 0.0, 0.082), (0.052, 0.22, 0.036), (0.12, 0, 0), 0.016); tj(oscu, (-0.065, 0.085, 0.068), (0.06, 0.06, 0.05), (0.12, 0, 0), 0.016); tj(oscu, (-0.065, -0.085, 0.05), (0.06, 0.06, 0.05), (0.12, 0, 0), 0.016); [tj(gris, (0.02 + i * 0.032, 0.0 - j * 0.03, 0.062 - j * 0.0036), (0.022, 0.02, 0.01), (0.12, 0, 0), 0.003) for i in range(3) for j in range(3)]; tj(pant, (0.05, 0.065, 0.072), (0.09, 0.035, 0.006), (0.12, 0, 0), 0.002); tj(mat('avisa', [(0.5, 0.03, 0.02)], luz=((1, 0.08, 0.04), 9)), (0.085, 0.1, 0.078), (0.014, 0.014, 0.01), (0.12, 0, 0), 0.003); p.tubo(oscu, [tq @ V(c) for c in ((-0.1, -0.06, 0.02), (-0.16, -0.1, 0.008), (-0.2, 0.0, 0.008), (-0.16, 0.16, 0.008))], 0.004, 6); z(p.obj('telefono'), 'llamada')
p = Pieza(); loza = mat('loza', [(0.5, 0.5, 0.47)], rug=0.3)
for x, y in ((-0.98, 0.2), (0.62, 0.34), (-0.66, 0.42)): a = MT((MX + x, MY + y, MZ)); p.cil(loza, a @ V((0, 0, 0)), a @ V((0, 0, 0.095)), 0.034, 0.04, n=20); p.cil(mat('cafe', [(0.02, 0.01, 0.005)], rug=0.2), a @ V((0, 0, 0.09)), a @ V((0, 0, 0.0965)), 0.033, n=20)
for x, y, a in ((-1.02, -0.3, 0.4), (-0.86, -0.34, 0.25), (1.06, 0.2, -0.5)): c = MT((MX + x, MY + y, MZ)) @ RZ(a); p.caja(oscu, c @ V((0, 0, 0.018)), (0.06, 0.14, 0.036), rot=(0, 0, a), bisel=0.01); p.cil(oscu, c @ V((0.018, 0.07, 0.02)), c @ V((0.018, 0.22, 0.02)), 0.006, n=8)
for i in range(3): p.caja(papel, (MX + 0.3 + i * 0.02, MY + 0.28 + i * 0.03, MZ + 0.002 + i * 0.001), (0.5, 0.36, 0.0012), rot=(0, 0, -0.12 + i * 0.16), bisel=0)
p.cil(oscu, (MX - 0.3, MY + 0.35, MZ + 0.01), (MX - 0.14, MY + 0.33, MZ + 0.01), 0.014, n=12); z(p.obj('cosas'), 'caso')
# ---------------------------------------------------------------- el equipo: miran el plano; uno se apoya en la mesa
G = [(-1.72, 3.5, -0.42, 'manoen', 1), (-0.98, 4.55, 0.10, 'alerta', 2), (1.16, 4.55, 0.22, 'manoen', 5), (1.92, 3.35, 0.62, 'alerta', 4)]; cab = []
for i, (x, y, a, po, se) in enumerate(G):
    n0 = set(bpy.data.objects.keys()); M = MT((x, y, 0)) @ RZ(a); soldado('us', po, se, mochila=0, casco_=1, M=M, arma=True, radio=1); nn = [o for k, o in bpy.data.objects.items() if k not in n0]
    e = M @ MT((0, -0.168, 1.36)) @ RZ(0) @ Matrix.Rotation(PI / 2, 4, 'X'); t = texto(K['txt'], 0.1, e, mat('bltx', [(0.62, 0.62, 0.58)], rug=0.9), 0.003, f'esp{i}'); z(nn + [t], f'eq{i}'); cab.append(M @ V((0, 0, 1.88)))
# ---------------------------------------------------------------- luz y cámara
wo = bpy.data.worlds.new('w'); s.world = wo; wo.use_nodes = True; wo.node_tree.nodes['Background'].inputs[0].default_value = (0.10, 0.12, 0.15, 1); wo.node_tree.nodes['Background'].inputs[1].default_value = 0.35
for x, y, w in ((-2.4, 1.5, 26), (2.4, 1.5, 26), (-2.4, 5.1, 34), (2.4, 5.1, 34), (0, 3.3, 30)):
    l = bpy.data.lights.new('area', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = 1.1, 0.26; l.energy = w; l.color = (0.86, 0.94, 1.0); o = liga(bpy.data.objects.new('area', l)); o.location = (x, y, ALT - 0.05)
foco((MX, MY - 0.1, 2.9), (MX, MY, MZ), (1, 0.78, 0.50), 150, 84, 0.12); q = Pieza(); q.tubo(oscu, [(MX, MY - 0.1, ALT), (MX, MY - 0.1, 2.98)], 0.008, 8); q.cil(oscu, (MX, MY - 0.1, 2.86), (MX, MY - 0.1, 3.0), 0.24, 0.05, n=32, tapas=False); q.obj('pantalla')
cam = camara((0.02, -2.35, 1.98), (0.02, 6.0, 1.40), 28); bpy.context.view_layer.update()
from bpy_extras.object_utils import world_to_camera_view as w2c
s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = W, H, 100; px = lambda v: [round(w2c(s, cam, V(v)).x, 4), round(1 - w2c(s, cam, V(v)).y, 4)]; yb = Y1 - 0.037
quad = lambda q: [px((q[0], yb, q[3])), px((q[1], yb, q[3])), px((q[1], yb, q[2])), px((q[0], yb, q[2]))]
J = dict(casos=quad(CQ), plan=quad(PQ), exp=[[px(v) for v in E] for E in EXP], cabezas=[px(v) for v in cab], puerta=px(((DX0 + DX1) / 2, Y1, 1.35)), telefono=px(tq @ V((0, 0, 0.1))), luz=px(tq @ V((0.085, 0.1, 0.085))), taquilla=px((X0 + 0.5, 5.5, 1.35)), mesa=px((MX, MY, MZ)))
json.dump(J, open(OUT + '.json', 'w'))
# qué hay en cada punto de la imagen
if U == 'swat':
    import cv2; dg = bpy.context.evaluated_depsgraph_get(); w, h = 480, 270; N = ['', 'casos', 'plan', 'puerta', 'taquilla', 'caso', 'llamada', 'eq0', 'eq1', 'eq2', 'eq3']; im = np.zeros((h, w), np.uint8); fr = cam.data.view_frame(scene=s); M = cam.matrix_world; o0 = M.translation; tr, br, bl, tl = [M @ v for v in fr]
    for j in range(h):
        for i in range(w):
            a = tl.lerp(tr, (i + 0.5) / w).lerp(bl.lerp(br, (i + 0.5) / w), (j + 0.5) / h); ok, _, _, _, ob, _ = s.ray_cast(dg, o0, (a - o0).normalized()); 
            if ok and ob.name in Z: im[j, i] = N.index(Z[ob.name])
    cv2.imwrite(OUT + '_zonas.png', im * 20)
print('escena', round(time.time() - t0), 's', len(bpy.data.objects)); c = s.cycles; c.samples = SPP; c.use_adaptive_sampling = True; c.adaptive_threshold = 0.02; c.use_denoising = True; c.max_bounces = 6; c.diffuse_bounces = 4; c.sample_clamp_indirect = 5; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = 0.75; s.render.image_settings.file_format = 'PNG'; s.render.filepath = OUT + '.png'; bpy.ops.render.render(write_still=True); print('hecha', round(time.time() - t0), 's')
