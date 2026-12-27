# Taller de las escenas del menú: todo se modela con código (sin modelos de nadie). Medidas en metros, z hacia arriba, cada figura mira hacia +y.
import bpy, bmesh, math, random
import numpy as np
from mathutils import Vector, Matrix, Euler, noise
C, S, PI = math.cos, math.sin, math.pi
V = Vector
def nueva():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; return s
def liga(o, col=None): (col or bpy.context.scene.collection).objects.link(o); return o
def coleccion(n, ver=True):
    c = bpy.data.collections.new(n); bpy.context.scene.collection.children.link(c); return c
# ---------------------------------------------------------------- materiales
def mat(n, cols, esc=4.0, rug=0.85, bump=0.0, besc=40.0, det=4.0, metal=0.0, pos=None, luz=None, coord='Object', trans=0.0, dist=0.0):
    m = bpy.data.materials.get(n)
    if m: return m
    m = bpy.data.materials.new(n); m.use_nodes = True; t = m.node_tree; N, L = t.nodes, t.links; b = next(x for x in N if x.type == 'BSDF_PRINCIPLED')
    b.inputs['Roughness'].default_value = rug; b.inputs['Metallic'].default_value = metal
    tc = N.new('ShaderNodeTexCoord'); cols = [cols] if isinstance(cols[0], (int, float)) else cols
    if len(cols) == 1: b.inputs['Base Color'].default_value = (*cols[0], 1)
    else:
        z = N.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value = esc; z.inputs['Detail'].default_value = det; z.inputs['Distortion'].default_value = dist; L.new(tc.outputs[coord], z.inputs['Vector']); r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; pos = pos or [0.3 + 0.4 * i / (len(cols) - 1) for i in range(len(cols))]
        while len(e) < len(cols): e.new(0.5)
        for i, c in enumerate(cols): e[i].position = pos[i]; e[i].color = (*c, 1)
        L.new(z.outputs[0], r.inputs[0]); L.new(r.outputs[0], b.inputs['Base Color'])
    if bump: z2 = N.new('ShaderNodeTexNoise'); z2.inputs['Scale'].default_value = besc; z2.inputs['Detail'].default_value = 5; L.new(tc.outputs[coord], z2.inputs['Vector']); q = N.new('ShaderNodeBump'); q.inputs['Strength'].default_value = bump; q.inputs['Distance'].default_value = 0.02; L.new(z2.outputs[0], q.inputs['Height']); L.new(q.outputs[0], b.inputs['Normal'])
    if luz: b.inputs['Emission Color'].default_value = (*luz[0], 1); b.inputs['Emission Strength'].default_value = luz[1]
    if trans: # hojas y lonas dejan pasar algo de luz
        tr = N.new('ShaderNodeBsdfTranslucent'); mx = N.new('ShaderNodeMixShader'); mx.inputs[0].default_value = trans; out = next(x for x in N if x.type == 'OUTPUT_MATERIAL'); src = b.inputs['Base Color'].links[0].from_socket if b.inputs['Base Color'].links else None
        if src: L.new(src, tr.inputs[0])
        else: tr.inputs[0].default_value = (*cols[0], 1)
        L.new(b.outputs[0], mx.inputs[1]); L.new(tr.outputs[0], mx.inputs[2]); L.new(mx.outputs[0], out.inputs[0])
    return m
# camuflaje: manchas de borde limpio, estiradas
def camo(n, cols, cortes, esc=7.0, est=(1, 1, 2.0)):
    m = bpy.data.materials.get(n)
    if m: return m
    m = bpy.data.materials.new(n); m.use_nodes = True; t = m.node_tree; N, L = t.nodes, t.links; b = next(x for x in N if x.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = 0.92; tc = N.new('ShaderNodeTexCoord'); last = None
    for i, c in enumerate(cols):
        if i == 0: v = N.new('ShaderNodeRGB'); v.outputs[0].default_value = (*c, 1); last = v.outputs[0]; continue
        mp = N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = est; mp.inputs['Location'].default_value = (i * 7.3, i * 3.1, i * 5.7); L.new(tc.outputs['Object'], mp.inputs[0]); z = N.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value = esc * (1 + 0.25 * i); z.inputs['Detail'].default_value = 3; z.inputs['Distortion'].default_value = 0.6; L.new(mp.outputs[0], z.inputs[0]); g = N.new('ShaderNodeMath'); g.operation = 'GREATER_THAN'; g.inputs[1].default_value = cortes[i - 1]; L.new(z.outputs[0], g.inputs[0]); x = N.new('ShaderNodeMixRGB'); L.new(g.outputs[0], x.inputs[0]); L.new(last, x.inputs[1]); x.inputs[2].default_value = (*c, 1); last = x.outputs[0]
    L.new(last, b.inputs['Base Color']); w = N.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value = 22; w.inputs['Detail'].default_value = 3; L.new(tc.outputs['Object'], w.inputs[0]); q = N.new('ShaderNodeBump'); q.inputs['Strength'].default_value = 0.55; q.inputs['Distance'].default_value = 0.012; L.new(w.outputs[0], q.inputs['Height']); L.new(q.outputs[0], b.inputs['Normal']); return m
# ---------------------------------------------------------------- piezas
class Pieza:
    """Va juntando geometría en una sola malla con varios materiales."""
    ang = 38
    def __init__(s): s.bm = bmesh.new(); s.mats = []; s.hechos = []
    def _parte(s): # cada operación de bmesh recorre toda la malla: se trabaja en trozos pequeños y se juntan al final
        if len(s.bm.verts) > 2500: s.hechos.append(s._malla()); s.bm = bmesh.new()
    def _malla(s): bmesh.ops.recalc_face_normals(s.bm, faces=s.bm.faces); me = bpy.data.meshes.new('trozo'); s.bm.to_mesh(me); s.bm.free(); return me
    def mi(s, m):
        if m not in s.mats: s.mats.append(m)
        return s.mats.index(m)
    def _pon(s, vs, m, M): bmesh.ops.transform(s.bm, matrix=M, verts=vs); i = s.mi(m); fs = {f for v in vs for f in v.link_faces}; [setattr(f, 'material_index', i) for f in fs]; return fs
    def caja(s, m, c, d, rot=(0, 0, 0), bisel=0.01, seg=2):
        s._parte(); g = bmesh.ops.create_cube(s.bm, size=1)['verts']; bmesh.ops.scale(s.bm, vec=d, verts=g)
        if bisel: es = list({e for v in g for e in v.link_edges}); r = bmesh.ops.bevel(s.bm, geom=es, offset=min(bisel, min(d) * 0.45), segments=seg, affect='EDGES', profile=0.5); g = list({v for f in r['faces'] for v in f.verts} | {v for v in g if v.is_valid}); fs = {f for v in g for f in v.link_faces}; g = list({v for f in fs for v in f.verts})
        s._pon(g, m, Matrix.Translation(c) @ Euler(rot).to_matrix().to_4x4()); return s
    def cil(s, m, a, b, r, r2=None, n=16, tapas=True):
        s._parte(); a, b = V(a), V(b); d = b - a; L = d.length or 1e-6; g = bmesh.ops.create_cone(s.bm, cap_ends=tapas, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=L)['verts']; s._pon(g, m, Matrix.Translation((a + b) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()); return s
    def bola(s, m, c, r, esc=(1, 1, 1), rot=(0, 0, 0), n=20):
        s._parte(); g = bmesh.ops.create_uvsphere(s.bm, u_segments=n, v_segments=max(6, n // 2 + 2), radius=r)['verts']; s._pon(g, m, Matrix.Translation(c) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Diagonal((*esc, 1))); return s
    def tubo(s, m, P, r, n=8):
        for a, b in zip(P, P[1:]): s.cil(m, a, b, r, n=n); s.bola(m, b, r, n=n)
        return s
    # perfil (y, z) extruido a lo ancho en x
    def perfil(s, m, P, x0, x1, bisel=0.02):
        a = [s.bm.verts.new((x0, y, z)) for y, z in P]; b = [s.bm.verts.new((x1, y, z)) for y, z in P]; n = len(P); fs = [s.bm.faces.new(a[::-1]), s.bm.faces.new(b)] + [s.bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i])) for i in range(n)]; i = s.mi(m)
        if bisel: es = list({e for f in fs for e in f.edges}); r = bmesh.ops.bevel(s.bm, geom=es, offset=bisel, segments=2, affect='EDGES'); fs = r['faces'] + [f for f in fs if f.is_valid]
        for f in {g for f in fs for v in f.verts for g in v.link_faces}: f.material_index = i
        return s
    def obj(s, n='pieza', liso=True, col=None):
        T = s.hechos + [s._malla()]; b = bmesh.new(); [(b.from_mesh(q), bpy.data.meshes.remove(q)) for q in T]; me = bpy.data.meshes.new(n); b.to_mesh(me); b.free(); [me.materials.append(m) for m in s.mats]
        if liso: me.shade_auto_smooth(angle=math.radians(s.ang)) if hasattr(me, 'shade_auto_smooth') else [setattr(p, 'use_smooth', True) for p in me.polygons]
        return liga(bpy.data.objects.new(n, me), col)
def liso(o): [setattr(p, 'use_smooth', True) for p in o.data.polygons]; return o
def aplica(o):
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me; return o
# cuerpo blando: cápsulas fundidas y alisadas, con arrugas
def carne(m, caps, vox=0.011, arruga=0.006, sua=6, sem=0, n='cuerpo'):
    p = Pieza()
    for c in caps:
        a, b, r0, r1 = V(c[0]), V(c[1]), c[2], c[3]; k = max(2, int((b - a).length / 0.03)); p.cil(m, a, b, r0, r1, n=14); p.bola(m, a, r0, n=14); p.bola(m, b, r1, n=14)
    o = p.obj(n); r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = vox; q = o.modifiers.new('s', 'SMOOTH'); q.factor = 0.6; q.iterations = sua; aplica(o)
    if arruga:
        me = o.data; me.calc_loop_triangles() if hasattr(me, 'calc_loop_triangles') else None; ns = [v.normal.copy() for v in me.vertices]
        for v, nr in zip(me.vertices, ns): c = v.co; w = noise.noise(V((c.x * 13 + sem, c.y * 13, c.z * 7))) + 0.6 * noise.noise(V((c.x * 27, c.y * 27 + sem, c.z * 17))); v.co = c + nr * (w * arruga)
    if not o.data.materials: o.data.materials.append(m)
    return liso(o)
def junta(objs, n, M=None):
    pa = liga(bpy.data.objects.new(n, None))
    for o in objs: o.parent = pa
    if M: pa.matrix_world = M
    return pa
# ---------------------------------------------------------------- armas
def m4(p, met, neg, tan):
    # a lo largo de +y, empuñadura en el origen
    p.caja(neg, (0, 0.06, 0.035), (0.03, 0.2, 0.05), bisel=0.006); p.caja(neg, (0, 0.045, 0.0), (0.028, 0.16, 0.045), bisel=0.006); p.caja(neg, (0, -0.03, -0.045), (0.028, 0.045, 0.1), rot=(-0.35, 0, 0), bisel=0.01); p.cil(neg, (0, -0.05, 0.03), (0, -0.16, 0.03), 0.016); p.caja(neg, (0, -0.2, 0.01), (0.034, 0.13, 0.085), rot=(0.12, 0, 0), bisel=0.014); p.caja(tan, (0, 0.26, 0.036), (0.048, 0.2, 0.052), bisel=0.008)
    p.cil(met, (0, 0.35, 0.036), (0, 0.55, 0.036), 0.0085); p.cil(met, (0, 0.55, 0.036), (0, 0.595, 0.036), 0.0115); p.caja(met, (0, 0.37, 0.075), (0.012, 0.03, 0.06), bisel=0.003); p.caja(neg, (0, 0.085, -0.07), (0.022, 0.06, 0.11), rot=(0.12, 0, 0), bisel=0.005); p.caja(neg, (0, 0.102, -0.135), (0.022, 0.058, 0.07), rot=(0.28, 0, 0), bisel=0.005); p.cil(neg, (0, 0.03, 0.095), (0, 0.13, 0.095), 0.02); p.caja(neg, (0, 0.08, 0.07), (0.02, 0.05, 0.02), bisel=0.003); p.cil(neg, (0, 0.29, -0.0), (0, 0.29, -0.075), 0.016); p.caja(neg, (0.034, 0.31, 0.045), (0.022, 0.07, 0.03), bisel=0.005)
def g3(p, met, neg, mad): # fusil largo de los ochenta
    p.caja(neg, (0, 0.05, 0.03), (0.034, 0.34, 0.05), bisel=0.008); p.caja(neg, (0, -0.03, -0.045), (0.03, 0.045, 0.1), rot=(-0.4, 0, 0), bisel=0.01); p.caja(mad, (0, -0.24, 0.005), (0.036, 0.25, 0.075), rot=(0.1, 0, 0), bisel=0.014); p.caja(mad, (0, 0.33, 0.018), (0.045, 0.23, 0.05), bisel=0.012); p.cil(met, (0, 0.44, 0.022), (0, 0.72, 0.022), 0.0085); p.cil(met, (0, 0.2, 0.052), (0, 0.5, 0.052), 0.011); p.cil(met, (0, 0.5, 0.022), (0, 0.5, 0.075), 0.007); p.cil(met, (0, 0.72, 0.022), (0, 0.77, 0.022), 0.011); p.caja(neg, (0, 0.11, -0.07), (0.024, 0.075, 0.15), rot=(0.06, 0, 0), bisel=0.005)
# ---------------------------------------------------------------- soldados
def pal(k):
    if k == 'us': return dict(tela=camo('ocp', [(0.19, 0.155, 0.10), (0.125, 0.13, 0.075), (0.062, 0.075, 0.042), (0.075, 0.048, 0.03), (0.33, 0.29, 0.20)], [0.5, 0.58, 0.63, 0.68], 6.5), equipo=camo('ocpg', [(0.17, 0.14, 0.092), (0.115, 0.118, 0.07), (0.058, 0.066, 0.038), (0.07, 0.045, 0.028)], [0.52, 0.6, 0.66], 8), cincha=mat('cincha', [(0.15, 0.125, 0.08), (0.10, 0.085, 0.055)], 30, 0.9), bota=mat('bota', [(0.17, 0.12, 0.07), (0.11, 0.08, 0.05)], 14, 0.85, 0.3), guante=mat('guante', [(0.10, 0.085, 0.055)], rug=0.9))
    return dict(tela=mat('oliva', [(0.055, 0.062, 0.032), (0.075, 0.08, 0.043), (0.043, 0.05, 0.027)], 5, 0.93, 0.5, 26), equipo=mat('lona', [(0.05, 0.052, 0.03), (0.075, 0.072, 0.045)], 9, 0.9, 0.4, 60), cincha=mat('cinch2', [(0.05, 0.05, 0.03)], rug=0.9), bota=mat('botan', [(0.018, 0.016, 0.014), (0.05, 0.04, 0.03)], 12, 0.55, 0.3), guante=mat('guanten', [(0.03, 0.027, 0.02)], rug=0.9))
def soldado(k='us', pose='alerta', sem=0, mochila=1, casco=1, M=None, arma=True):
    Q = pal(k); T, G, W, piel = Q['tela'], Q['equipo'], Q['cincha'], mat('piel', [(0.36, 0.2, 0.13)], rug=0.6); neg = mat('polim', [(0.018, 0.018, 0.02)], rug=0.45, bump=0.1, besc=200); met = mat('acero', [(0.03, 0.03, 0.033)], rug=0.35, metal=0.8); tan = mat('guardam', [(0.12, 0.10, 0.065)], rug=0.6); R = random.Random(sem)
    J = dict(pel=V((0, 0, 0.97)), pec=V((0, 0.0, 1.38)), cue=V((0, 0.005, 1.5)), cab=V((0, 0.03, 1.66)), hL=V((-0.19, 0, 1.43)), hR=V((0.19, 0, 1.43)), cL=V((-0.3, 0.02, 1.16)), cR=V((0.29, -0.02, 1.16)), mL=V((-0.2, 0.26, 1.1)), mR=V((0.14, 0.16, 1.04)), aL=V((-0.095, 0, 0.93)), aR=V((0.095, 0, 0.93)), rL=V((-0.14, 0.05, 0.51)), rR=V((0.13, 0.02, 0.51)), pL=V((-0.17, 0.02, 0.09)), pR=V((0.16, -0.05, 0.09))); incl = 0.0; ar = (V((0.13, 0.17, 1.06)), (0.5, 0, 0.75)); mira = (0, 0, 0)
    if pose == 'alerta': ar = (V((0.12, 0.17, 1.07)), (-0.55, 0.0, 0.62)); J.update(mL=V((-0.09, 0.36, 1.0)), cL=V((-0.29, 0.14, 1.14)), mR=V((0.13, 0.17, 1.03)), cR=V((0.32, 0.0, 1.17))); mira = (0, 0, 0.15)
    elif pose == 'manoen': ar = (V((0.02, 0.2, 1.24)), (-0.95, 0.35, 0.95)); J.update(cR=V((0.33, -0.02, 1.18)), mR=V((0.17, 0.11, 1.03)), cL=V((-0.34, -0.03, 1.2)), mL=V((-0.17, 0.07, 1.02))); mira = (0.02, 0, -0.35)
    elif pose == 'agachado': # rodilla en tierra
        d = V((0, 0, -0.42)); [J.__setitem__(q, J[q] + d + V((0, 0.03, 0))) for q in ('pel', 'pec', 'cue', 'cab', 'hL', 'hR', 'aL', 'aR')]; J.update(rL=V((-0.15, 0.4, 0.5)), pL=V((-0.15, 0.36, 0.08)), rR=V((0.15, 0.1, 0.1)), pR=V((0.15, -0.34, 0.1)), cL=V((-0.26, 0.25, 0.78)), mL=V((-0.1, 0.47, 0.85)), cR=V((0.31, 0.08, 0.76)), mR=V((0.13, 0.2, 0.8))); ar = (V((0.12, 0.2, 0.86)), (-0.02, 0, 0.12))
    elif pose == 'apoyado': # de codos en el parapeto, mirando el valle
        J.update(pec=V((0, 0.22, 1.27)), cue=V((0, 0.29, 1.37)), cab=V((0, 0.36, 1.5)), hL=V((-0.19, 0.2, 1.31)), hR=V((0.19, 0.2, 1.31)), cL=V((-0.27, 0.47, 1.13)), cR=V((0.27, 0.47, 1.13)), mL=V((-0.04, 0.62, 1.17)), mR=V((0.05, 0.6, 1.2)), pel=V((0, -0.05, 0.96)), aL=V((-0.095, -0.05, 0.92)), aR=V((0.095, -0.05, 0.92)), rL=V((-0.12, 0.02, 0.5)), pL=V((-0.13, -0.03, 0.09)), rR=V((0.13, -0.1, 0.52)), pR=V((0.17, -0.3, 0.1))); incl = 0.42; ar = None
    ejeT = (J['cue'] - J['pel']).normalized(); rotT = Euler((-math.atan2(ejeT.y, ejeT.z), 0, 0)); O = []
    pt = lambda q: J['pel'] + rotT.to_matrix() @ (V(q) - V((0, 0, 0.97))) # de coordenadas de pie a las del tronco inclinado
    ab = 0.012 if k == 'us' else 0.02 # la guerrera de los ochenta va más suelta
    caps = [(pt((0, 0, 1.0)), pt((0, 0, 1.12)), 0.135 + ab, 0.13 + ab), (pt((0, 0, 1.1)), pt((0, 0.0, 1.34)), 0.13 + ab, 0.135 + ab), (pt((-0.09, 0, 1.33)), pt((0.09, 0, 1.33)), 0.125 + ab, 0.125 + ab), (J['hL'], J['hR'], 0.075 + ab * 0.6, 0.075 + ab * 0.6), (J['cue'], pt((0, 0.01, 1.4)), 0.075, 0.1)]
    for l in 'LR': caps += [(J['h' + l], J['c' + l], 0.069 + ab * 0.5, 0.055 + ab * 0.6), (J['c' + l], J['c' + l].lerp(J['m' + l], 0.86), 0.055 + ab * 0.6, 0.042), (J['a' + l], J['r' + l], 0.098 + ab * 0.4, 0.075 + ab * 0.4), (J['r' + l], J['r' + l].lerp(J['p' + l], 0.8), 0.072 + ab * 0.4, 0.066)]
    if k != 'us': caps.append((pt((0, 0, 0.84)), pt((0, 0, 1.0)), 0.165, 0.15)) # faldón
    O.append(carne(T, caps, arruga=0.0075, sem=sem * 3.7))
    p = Pieza()
    for l in 'LR':
        f, r = J['p' + l], J['r' + l]; d = (r - f).normalized(); tum = pose == 'agachado' and l == 'R'
        if tum: p.cil(Q['bota'], f + V((0, 0.02, 0.02)), f + V((0, 0.16, 0.03)), 0.06, 0.066); p.caja(Q['bota'], f + V((0, -0.05, 0.0)), (0.095, 0.1, 0.2), rot=(0.5, 0, 0), bisel=0.035, seg=3)
        else: p.cil(Q['bota'], f + V((0, 0, -0.03)), f + d * 0.2, 0.052, 0.066); p.caja(Q['bota'], f + V((0, 0.055, -0.042)), (0.1, 0.27, 0.085), bisel=0.036, seg=3); p.caja(neg, f + V((0, 0.055, -0.08)), (0.104, 0.28, 0.022), bisel=0.008)
        h, c = J['m' + l], J['c' + l]; u = (h - c).normalized(); p.bola(Q['guante'], h, 0.043, (0.8, 1.15, 1.0), n=12); [p.cil(Q['guante'], h + u * 0.02 + V((0.012 * (i - 1.5), 0, 0.01)), h + u * 0.07 + V((0.01 * (i - 1.5), 0.015, -0.025)), 0.011, 0.009, n=8) for i in range(4)]
        if k == 'us': p.caja(mat('rodill', [(0.12, 0.10, 0.065)], rug=0.8), r + V((0, 0.065, 0.0)), (0.12, 0.04, 0.15), bisel=0.018, seg=3)
    # cabeza y casco
    cb, Mr = J['cab'], Euler((-incl * 0.4 + mira[0], mira[1], mira[2])).to_matrix().to_4x4(); c0 = Matrix.Translation(cb) @ Mr; P = lambda q: c0 @ V(q); e = Mr.to_euler()
    p.bola(piel, P((0, 0.0, 0)), 0.095, (0.82, 1.04, 1.22), e); p.cil(piel, J['cue'] - V((0, 0, 0.03)), cb, 0.058, 0.055); p.bola(piel, P((0, 0.1, -0.02)), 0.017, (0.8, 1.2, 1.4), e)
    if casco:
        h = Pieza(); g = bmesh.ops.create_uvsphere(h.bm, u_segments=36, v_segments=20, radius=0.137)['verts']; i = h.mi(G)
        for v in g: v.co.y *= 1.12; v.co.x *= 0.96
        borde = (lambda y, x: -0.02 - 0.038 * (1 if abs(x) > 0.07 and k != 'us' else 0) - (0.03 if y < -0.02 else 0) + (0.024 if y > 0.09 else 0)) if k != 'us' else (lambda y, x: -0.018 - (0.026 if y < 0.0 else 0) + (0.018 if y > 0.09 else 0))
        bmesh.ops.delete(h.bm, geom=[v for v in g if v.co.z < borde(v.co.y, v.co.x) - 0.012], context='VERTS')
        for v in h.bm.verts:
            if v.co.z < 0.0: v.co.x *= 1.05; v.co.y *= 1.05
        for f in h.bm.faces: f.material_index = i
        ho = h.obj('casco'); sd = ho.modifiers.new('t', 'SOLIDIFY'); sd.thickness = 0.012; sd.offset = 1; ho.matrix_world = Matrix.Translation(cb + V((0, 0, 0.035))) @ Mr; O.append(ho)
        p.tubo(W, [P((-0.1, 0.01, 0.01)), P((-0.085, 0.045, -0.085)), P((0, 0.09, -0.125)), P((0.085, 0.045, -0.085)), P((0.1, 0.01, 0.01))], 0.007, 6)
        if k == 'us': p.caja(neg, P((0, 0.158, 0.075)), (0.05, 0.018, 0.045), rot=(e.x + 0.35, e.y, e.z), bisel=0.006); [p.bola(mat('auric', [(0.05, 0.05, 0.035)], rug=0.6), P((s * 0.112, 0.0, -0.005)), 0.042, (0.55, 0.85, 1.1), e, n=14) for s in (-1, 1)]; p.caja(W, P((0, -0.156, 0.07)), (0.09, 0.012, 0.03), rot=(e.x - 0.3, e.y, e.z), bisel=0.005); h2 = [P((C(a) * 0.137, S(a) * 0.158 , 0.052)) for a in [i * PI / 12 for i in range(25)]]; p.tubo(W, h2, 0.006, 6)
        else: h2 = [P((C(a) * 0.137, S(a) * 0.157, 0.048)) for a in [i * PI / 12 for i in range(25)]]; p.tubo(W, h2, 0.0085, 6)
    # equipo
    rt = rotT; cj = lambda m, q, d, b=0.015, rr=(0, 0, 0), sg=3: p.caja(m, pt(q), d, rot=(rt.x + rr[0], rr[1], rr[2]), bisel=b, seg=sg)
    if k == 'us':
        cj(G, (0, 0.145, 1.29), (0.285, 0.055, 0.35), 0.022); cj(G, (0, -0.145, 1.3), (0.29, 0.055, 0.36), 0.022); [cj(G, (s * 0.165, 0.0, 1.21), (0.045, 0.27, 0.15), 0.018) for s in (-1, 1)]; [cj(G, (s * 0.1, 0.0, 1.475), (0.06, 0.25, 0.035), 0.014) for s in (-1, 1)]
        for i in range(3): cj(G, ((i - 1) * 0.09, 0.2, 1.2), (0.082, 0.062, 0.16), 0.016); cj(W, ((i - 1) * 0.09, 0.234, 1.25), (0.05, 0.006, 0.055), 0.003)
        for z in range(5): cj(W, (0, -0.176, 1.18 + z * 0.058), (0.26, 0.006, 0.022), 0.002)
        cj(G, (0.2, -0.05, 1.22), (0.06, 0.1, 0.17), 0.016); cj(neg, (-0.17, -0.11, 1.33), (0.045, 0.06, 0.17), 0.01); p.tubo(neg, [pt((-0.17, -0.11, 1.42)), pt((-0.175, -0.13, 1.62)), pt((-0.18, -0.2, 1.86))], 0.0035, 6); cj(G, (0.19, 0.02, 0.99), (0.07, 0.13, 0.14), 0.02); cj(G, (-0.17, -0.12, 1.0), (0.1, 0.07, 0.15), 0.025); p.tubo(W, [pt((-0.165, 0.0, 1.05)), pt((0, 0.155, 1.05)), pt((0.165, 0, 1.05)), pt((0, -0.15, 1.05)), pt((-0.165, 0, 1.05))], 0.016, 8)
        if mochila: cj(G, (0, -0.265, 1.33), (0.3, 0.19, 0.42), 0.06, sg=4); cj(G, (0, -0.375, 1.27), (0.23, 0.07, 0.25), 0.032, sg=4); [cj(W, (s * 0.09, -0.366, 1.36), (0.024, 0.02, 0.36), 0.006) for s in (-1, 1)]; cj(G, (0, -0.27, 1.555), (0.27, 0.13, 0.06), 0.028); [cj(W, (s * 0.1, 0.03, 1.5), (0.045, 0.3, 0.02), 0.008) for s in (-1, 1)]
    else:
        p.tubo(W, [pt((-0.17, 0.0, 1.03)), pt((-0.1, 0.16, 1.03)), pt((0.1, 0.165, 1.03)), pt((0.18, 0, 1.03)), pt((0.1, -0.165, 1.03)), pt((-0.1, -0.165, 1.03)), pt((-0.18, 0, 1.03))], 0.027, 8); [p.tubo(W, [pt((s * 0.09, 0.175, 1.06)), pt((s * 0.105, 0.168, 1.34)), pt((s * 0.1, 0.0, 1.49)), pt((s * 0.07, -0.17, 1.34)), pt((s * 0.045, -0.175, 1.06))], 0.019, 8) for s in (-1, 1)]
        [cj(G, (s * 0.105, 0.185, 1.03), (0.1, 0.07, 0.15), 0.02) for s in (-1, 1)]; cj(G, (0.17, -0.12, 0.98), (0.1, 0.09, 0.2), 0.04); cj(G, (-0.16, -0.13, 0.99), (0.12, 0.1, 0.17), 0.03); cj(G, (0, -0.2, 1.0), (0.17, 0.1, 0.16), 0.03); p.cil(mat('esteril', [(0.09, 0.085, 0.055)], rug=0.95), pt((-0.2, -0.2, 1.1)), pt((0.2, -0.2, 1.1)), 0.055)
        if mochila: cj(G, (0, -0.25, 1.33), (0.34, 0.2, 0.4), 0.06, sg=4); [cj(G, ((i - 1) * 0.11, -0.365, 1.22), (0.1, 0.07, 0.14), 0.024) for i in range(3)]; p.cil(T, pt((-0.24, -0.24, 1.58)), pt((0.24, -0.24, 1.58)), 0.07)
    O.append(p.obj('equipo'))
    if arma and ar: q = Pieza(); (m4 if k == 'us' else g3)(q, met, neg, tan if k == 'us' else mat('verdef', [(0.035, 0.045, 0.028)], rug=0.5)); o = q.obj('arma'); o.matrix_world = Matrix.Translation(ar[0]) @ Euler((ar[1][0], ar[1][1], ar[1][2]), 'ZXY').to_matrix().to_4x4(); O.append(o)
    return junta(O, 'soldado', M)
