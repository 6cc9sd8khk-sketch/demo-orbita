# ORBITA Meridian — процедурная модель часов для Blender 5.x
# blender -b -P watch.py -- build                      → watch.blend + ../model/meridian.glb
# blender -b watch.blend -P watch.py -- render NAME DIAL METAL STRAP VIEW RES SAMPLES
import bpy, bmesh, math, os, sys
from mathutils import Vector, Matrix
TAU = math.tau
HERE = os.path.dirname(os.path.abspath(__file__))
TEX = os.path.join(HERE, 'tex')
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['build']
bpy.ops.wm.read_factory_settings(use_empty=True)

# ------------------------------------------------------------ утилиты
def scn(): return bpy.context.scene

def link(ob, parent=None):
    scn().collection.objects.link(ob)
    if parent: ob.parent = parent
    return ob

def empty(name, parent=None):
    e = bpy.data.objects.new(name, None); e.empty_display_size = .2
    return link(e, parent)

def finish(bm, name, mat, parent, loc=(0, 0, 0), smooth_angle=38, uv=None, rot=None):
    if uv: planar_uv(bm, *uv)
    for f in bm.faces: f.smooth = True
    for e in bm.edges:
        if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(smooth_angle): e.smooth = False
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    if mat: me.materials.append(mat)
    ob = bpy.data.objects.new(name, me); ob.location = loc
    if rot: ob.rotation_euler = rot
    return link(ob, parent)

def planar_uv(bm, scale=1.0, off=(.5, .5)):
    lay = bm.loops.layers.uv.verify()
    for f in bm.faces:
        for l in f.loops: l[lay].uv = (l.vert.co.x * scale + off[0], l.vert.co.y * scale + off[1])

def rnd(pts, n=6):
    out = []
    for i, p in enumerate(pts):
        if i == 0 or i == len(pts) - 1 or len(p) < 3: out.append((p[0], p[1])); continue
        a, b, rr = pts[i - 1], pts[i + 1], p[2]
        v1 = (a[0] - p[0], a[1] - p[1]); v2 = (b[0] - p[0], b[1] - p[1])
        l1, l2 = math.hypot(*v1), math.hypot(*v2)
        s = (p[0] + v1[0] / l1 * rr, p[1] + v1[1] / l1 * rr); e = (p[0] + v2[0] / l2 * rr, p[1] + v2[1] / l2 * rr)
        for k in range(n + 1):
            t = k / n; u = 1 - t
            out.append((u * u * s[0] + 2 * u * t * p[0] + t * t * e[0], u * u * s[1] + 2 * u * t * p[1] + t * t * e[1]))
    return out

def lathe(name, prof, mat, parent, seg=192, angle=30, uv=None):
    bm = bmesh.new()
    vs = [bm.verts.new((r, 0, z)) for r, z in prof]
    es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
    bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 0, 1), angle=TAU, steps=seg, use_merge=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return finish(bm, name, mat, parent, smooth_angle=angle, uv=uv)

def arc(cx, cy, r, a0, a1, n):
    return [(cx + math.cos(a0 + (a1 - a0) * k / n) * r, cy + math.sin(a0 + (a1 - a0) * k / n) * r) for k in range(n + 1)]

def slab(name, outlines, depth, bevel, mat, parent, loc=(0, 0, 0), bres=2, uv=None, angle=50):
    """2D-контур (первый — внешний, остальные — отверстия) → выдавленная деталь со скруглённой кромкой."""
    cu = bpy.data.curves.new(name + '_cu', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
    cu.extrude = max(depth / 2 - bevel, 1e-4); cu.bevel_depth = bevel; cu.bevel_resolution = bres
    for pts in outlines:
        sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
        for i, (x, y) in enumerate(pts): sp.points[i].co = (x, y, 0, 1)
        sp.use_cyclic_u = True
    tmp = bpy.data.objects.new('tmp', cu); scn().collection.objects.link(tmp)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(dg))
    bpy.data.objects.remove(tmp); bpy.data.curves.remove(cu)
    bm = bmesh.new(); bm.from_mesh(me); bpy.data.meshes.remove(me)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, depth / 2))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    return finish(bm, name, mat, parent, loc, smooth_angle=angle, uv=uv)

def cyl(name, r, h, mat, parent, loc=(0, 0, 0), seg=48, bevel=0.0, axis='Z', rot=None, uv=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r, radius2=r, depth=h)
    if bevel:
        edges = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(60)]
        bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=3, profile=.5, affect='EDGES', clamp_overlap=True)
    if axis == 'X': bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(math.pi / 2, 3, 'Y'))
    return finish(bm, name, mat, parent, loc, smooth_angle=50, uv=uv, rot=rot)

def rbox(name, sx, sy, sz, bevel, mat, parent, loc=(0, 0, 0), rot=None, seg=3):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, verts=bm.verts, vec=(sx, sy, sz))
    if bevel: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
    return finish(bm, name, mat, parent, loc, smooth_angle=50, rot=rot)

# ------------------------------------------------------------ материалы
def node_mat(name):
    m = bpy.data.materials.new(name)
    try: m.use_nodes = True
    except Exception: pass
    nt = m.node_tree; p = nt.nodes.get('Principled BSDF')
    return m, nt, p

def img(path, non_color=False):
    im = bpy.data.images.load(os.path.join(TEX, path), check_existing=True)
    if non_color: im.colorspace_settings.name = 'Non-Color'
    return im

def radial_tangent(nt, p, rot=0.0):
    t = nt.nodes.new('ShaderNodeTangent'); t.direction_type = 'RADIAL'; t.axis = 'Z'
    nt.links.new(t.outputs[0], p.inputs['Tangent']); p.inputs['Anisotropic Rotation'].default_value = rot

def tex_node(nt, image, scale=1.0, rotate=0.0, planar=False):
    tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = image
    if scale != 1.0 or rotate:
        mp = nt.nodes.new('ShaderNodeMapping'); tc = nt.nodes.new('ShaderNodeTexCoord')
        mp.inputs['Scale'].default_value = (scale, scale, 1); mp.inputs['Rotation'].default_value = (0, 0, rotate)
        nt.links.new(tc.outputs['UV'], mp.inputs['Vector']); nt.links.new(mp.outputs[0], tn.inputs['Vector'])
    return tn

def metal(name, col, rough, aniso=0.0, radial=False, coat=0.0):
    m, nt, p = node_mat(name)
    p.inputs['Base Color'].default_value = (*col, 1); p.inputs['Metallic'].default_value = 1; p.inputs['Roughness'].default_value = rough
    if aniso:
        p.inputs['Anisotropic'].default_value = aniso
        if radial: radial_tangent(nt, p, .25 if radial == 'sun' else 0)
    if coat: p.inputs['Coat Weight'].default_value = coat; p.inputs['Coat Roughness'].default_value = .03
    return m

METALS = {'steel': ((.86, .87, .88), .07, .24), 'titan': ((.62, .63, .65), .16, .32),
          'bronze': ((.80, .52, .30), .12, .28), 'rose': ((.95, .66, .55), .06, .22)}
IDX = {'obsidian': (.98, .80, .50), 'adriatic': (.93, .94, .95), 'olive': (.98, .80, .50), 'opal': (.95, .66, .55)}

def make_materials(cfg):
    col, rp, rb = METALS[cfg['metal']]
    M = {}
    M['case_polish'] = metal('case_polish', col, rp, coat=.3)
    M['case_brushed'] = metal('case_brushed', col, rb, aniso=.75, radial=True)
    M['rehaut'] = metal('rehaut', (.12, .12, .13), .45)
    M['crown_cap'] = metal('crown_cap', (.98, .8, .5), .15)
    # циферблат: цвет из текстуры + анизотропия «солнечные лучи»
    m, nt, p = node_mat('dial'); tn = tex_node(nt, img('dial_%s.png' % cfg['dial']))
    nt.links.new(tn.outputs['Color'], p.inputs['Base Color'])
    p.inputs['Metallic'].default_value = .15 if cfg['dial'] == 'opal' else .55
    p.inputs['Roughness'].default_value = .26; p.inputs['Anisotropic'].default_value = .9; radial_tangent(nt, p, .25)
    p.inputs['Coat Weight'].default_value = .6; p.inputs['Coat Roughness'].default_value = .08
    M['dial'] = m
    M['index'] = metal('index', IDX[cfg['dial']], .05, coat=.5)
    m, nt, p = node_mat('lume'); p.inputs['Base Color'].default_value = (.92, .93, .86, 1); p.inputs['Roughness'].default_value = .55
    p.inputs['Emission Color'].default_value = (.6, 1, .65, 1); p.inputs['Emission Strength'].default_value = .02; M['lume'] = m
    M['hand'] = metal('hand', IDX[cfg['dial']], .12, coat=.6)
    acc = {'obsidian': (.85, .6, .3), 'adriatic': (.9, .68, .4), 'olive': (.85, .6, .3), 'opal': (.55, .3, .12)}[cfg['dial']]
    M['seconds'] = metal('seconds', acc, .18)
    m, nt, p = node_mat('sapphire'); p.inputs['Base Color'].default_value = (1, 1, 1, 1); p.inputs['Roughness'].default_value = 0
    p.inputs['Transmission Weight'].default_value = 1; p.inputs['IOR'].default_value = 1.77
    p.inputs['Thin Film Thickness'].default_value = 140; p.inputs['Thin Film IOR'].default_value = 1.3; M['sapphire'] = m
    # механизм
    m, nt, p = node_mat('plate'); tn = tex_node(nt, img('perlage.png'), scale=9)
    nt.links.new(tn.outputs['Color'], p.inputs['Base Color']); p.inputs['Metallic'].default_value = 1; p.inputs['Roughness'].default_value = .33; M['plate'] = m
    m, nt, p = node_mat('bridge'); tn = tex_node(nt, img('cotes.png'), scale=10, rotate=.6)
    nt.links.new(tn.outputs['Color'], p.inputs['Base Color']); p.inputs['Metallic'].default_value = 1; p.inputs['Roughness'].default_value = .2
    p.inputs['Coat Weight'].default_value = .2; M['bridge'] = m
    M['gold'] = metal('gold', (1.0, .76, .42), .22)
    M['gold_polish'] = metal('gold_polish', (1.0, .8, .5), .06)
    M['steel_polish'] = metal('steel_polish', (.9, .91, .92), .05)
    M['ratchet'] = metal('ratchet', (.9, .91, .92), .2, aniso=.85, radial='sun')
    m, nt, p = node_mat('ruby'); p.inputs['Base Color'].default_value = (.75, .02, .1, 1); p.inputs['Roughness'].default_value = 0
    p.inputs['Transmission Weight'].default_value = .85; p.inputs['IOR'].default_value = 1.76; p.inputs['Coat Weight'].default_value = 1; M['ruby'] = m
    M['blued'] = metal('blued', (.06, .17, .62), .18, coat=.8)
    M['slot'] = metal('slot', (.02, .04, .12), .5)
    m, nt, p = node_mat('rotor'); tn = tex_node(nt, img('cotes.png'), scale=10, rotate=.6)
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1
    mix.inputs['B'].default_value = (1, .8, .5, 1); nt.links.new(tn.outputs['Color'], mix.inputs['A']); nt.links.new(mix.outputs['Result'], p.inputs['Base Color'])
    p.inputs['Metallic'].default_value = 1; p.inputs['Roughness'].default_value = .18; M['rotor'] = m
    M['tungsten'] = metal('tungsten', (.6, .62, .65), .12)
    for k, f in (('engrave_sig', 'sig.png'), ('engrave_sig2', 'sig2.png'), ('engrave_rotor', 'rotorlogo.png')):
        m, nt, p = node_mat(k); tn = tex_node(nt, img(f)); nt.links.new(tn.outputs['Color'], p.inputs['Base Color'])
        nt.links.new(tn.outputs['Alpha'], p.inputs['Alpha']); p.inputs['Metallic'].default_value = .9; p.inputs['Roughness'].default_value = .3
        try: m.surface_render_method = 'BLENDED'
        except Exception: pass
        M[k] = m
    # крышка
    m, nt, p = node_mat('caseback'); tn = tex_node(nt, img('back.png'))
    mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1
    mix.inputs['B'].default_value = (*[c * 1.6 for c in col], 1); nt.links.new(tn.outputs['Color'], mix.inputs['A']); nt.links.new(mix.outputs['Result'], p.inputs['Base Color'])
    p.inputs['Metallic'].default_value = 1; p.inputs['Roughness'].default_value = .25; M['caseback'] = m
    m, nt, p = node_mat('back_inner'); tn = tex_node(nt, img('perlage.png'), scale=9)
    nt.links.new(tn.outputs['Color'], p.inputs['Base Color']); p.inputs['Metallic'].default_value = 1; p.inputs['Roughness'].default_value = .35; M['back_inner'] = m
    # ремешок
    for k, f, r, sh in (('leather_cognac', 'leather_cognac.png', .55, .12), ('leather_black', 'leather_black.png', .5, .12), ('rubber', 'rubber.png', .7, 0)):
        m, nt, p = node_mat(k); tn = tex_node(nt, img(f)); nt.links.new(tn.outputs['Color'], p.inputs['Base Color'])
        p.inputs['Roughness'].default_value = r; p.inputs['Sheen Weight'].default_value = sh
        bump = nt.nodes.new('ShaderNodeBump'); nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 260
        bump.inputs['Strength'].default_value = .12; nt.links.new(nz.outputs['Fac'], bump.inputs['Height']); nt.links.new(bump.outputs['Normal'], p.inputs['Normal'])
        M[k] = m
    return M

# ------------------------------------------------------------ модель
def build(cfg):
    M = make_materials(cfg)
    W = empty('WATCH')
    L = {k: empty('L_' + k, W) for k in ('back', 'move', 'dial', 'hands', 'case', 'glass')}

    # ---- КОРПУС
    lathe('case_mid', rnd([(.855, -.19), (.95, -.205, .02), (1.005, -.15, .045), (1.005, .13, .045), (.975, .175, .02), (.855, .175)]), M['case_brushed'], L['case'])
    lathe('bezel', rnd([(.845, .172), (.99, .172, .01), (1.0, .2, .02), (.975, .25, .035), (.9, .272, .02), (.855, .262, .01), (.84, .235)], 8), M['case_polish'], L['case'], angle=60)
    lathe('rehaut', [(.845, .235), (.845, .07), (.8, .07)], M['rehaut'], L['case'])
    lug = [(.4, .8), (.67, .8), (.645, 1.0), (.62, 1.14), (.6, 1.2), (.57, 1.235), (.53, 1.243), (.49, 1.228), (.465, 1.19), (.44, 1.1)]
    for sx, sy in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
        pts = [(x * sx, y * sy) for x, y in lug]
        if sx * sy < 0: pts.reverse()
        ob = slab('lug', [pts], .25, .045, M['case_polish'], L['case'], (0, 0, -.16), bres=5, angle=70)
        me = ob.data
        for v in me.vertices:  # уходят вниз к запястью
            y = abs(v.co.y)
            if y > .9: v.co.z -= (y - .9) * .32 + (y - .9) ** 2 * .5
    # заводная головка с рифлением
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=180, radius1=.125, radius2=.125, depth=.15)
    for v in bm.verts:
        r = math.hypot(v.co.x, v.co.y)
        if r > .1:
            a = math.atan2(v.co.y, v.co.x); k = 1 - .055 * (.5 + .5 * math.cos(a * 30))
            v.co.x *= k; v.co.y *= k
    edges = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(60)]
    bmesh.ops.bevel(bm, geom=edges, offset=.012, segments=3, profile=.5, affect='EDGES', clamp_overlap=True)
    bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(math.pi / 2, 3, 'Y'))
    finish(bm, 'crown', M['case_polish'], L['case'], (1.1, 0, 0), smooth_angle=70)
    cyl('crown_tube', .07, .12, M['case_polish'], L['case'], (1.01, 0, 0), axis='X', bevel=.005)
    cyl('crown_cap', .085, .012, M['crown_cap'], L['case'], (1.18, 0, 0), axis='X', bevel=.003)

    # ---- ЦИФЕРБЛАТ
    bm = bmesh.new(); bmesh.ops.create_circle(bm, cap_ends=True, segments=192, radius=.845)
    finish(bm, 'dial', M['dial'], L['dial'], (0, 0, .05), uv=(1 / 1.69, (.5, .5)))
    for i in range(12):
        if i == 3: continue
        a = -i / 12 * TAU
        for dx in ((-.028, .028) if i == 0 else (0,)):
            c, s = math.cos(a), math.sin(a); x, y = dx * c - .66 * s, dx * s + .66 * c
            rbox('index', .04, .15, .03, .008, M['index'], L['dial'], (x, y, .062), rot=(0, 0, a))
            rbox('lume', .016, .11, .01, .003, M['lume'], L['dial'], (x, y, .078), rot=(0, 0, a), seg=1)
    o = [(-.07, -.053), (.07, -.053), (.07, .053), (-.07, .053)]; h = [(-.062, -.045), (.062, -.045), (.062, .045), (-.062, .045)]
    slab('date_frame', [o, h[::-1]], .008, .003, M['index'], L['dial'], (.845 * .995 * .66, 0, .05))

    # ---- СТРЕЛКИ
    def dauphine(name, Ln, w, tail, hgt, z):
        bm = bmesh.new()
        T, C, Lf, R, B = (bm.verts.new(p) for p in ((0, Ln, 0), (0, 0, hgt), (-w, 0, 0), (w, 0, 0), (0, -tail, 0)))
        for f in ((T, Lf, C), (T, C, R), (B, C, Lf), (B, R, C), (T, R, B, Lf)): bm.faces.new(f)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        return finish(bm, name, M['hand'], L['hands'], (0, 0, z), smooth_angle=10)
    hh = dauphine('hand_h', .47, .052, .07, .024, .085)
    hm = dauphine('hand_m', .73, .04, .09, .022, .108)
    hs = empty('hand_s', L['hands']); hs.location = (0, 0, .132)
    rbox('sec_needle', .009, .92, .006, .002, M['seconds'], hs, (0, .28, 0), seg=1)
    cyl('sec_counter', .028, .008, M['seconds'], hs, (0, -.12, 0), bevel=.002)
    cyl('hand_hub', .032, .07, M['hand'], L['hands'], (0, 0, .11), bevel=.006)
    cyl('sec_cap', .018, .012, M['seconds'], L['hands'], (0, 0, .142), bevel=.004)

    # ---- САПФИР
    lathe('sapphire', [(0, .262), (.6, .255), (.86, .24), (.86, .262), (.8, .272), (.6, .282), (.3, .29), (0, .292)], M['sapphire'], L['glass'], seg=160, angle=60)

    # ---- МЕХАНИЗМ
    MZ = -.12
    lathe('plate', [(0, MZ - .05), (.85, MZ - .05), (.85, MZ), (0, MZ)], M['plate'], L['move'], seg=160, angle=60, uv=(1 / 1.7, (.5, .5)))

    def gear_outline(r, n, th=None):
        th = th or min(.03, r * .09); st = TAU / n; pts = []
        for i in range(n):
            a = i * st
            for f, rr in ((0, r - th), (.18, r), (.48, r), (.66, r - th)): pts.append((math.cos(a + st * f) * rr, math.sin(a + st * f) * rr))
        return pts

    def gear(name, r, n, x, y, mat=None, spokes=0, depth=.014, z=.025, th=None):
        outl = [gear_outline(r, n, th)]
        if spokes:
            ri, ro = r * .28 + .012, r - (th or min(.03, r * .09)) - r * .14; gap = min(.5, .05 / ro * 2 + .18)
            for k in range(spokes):
                a0, a1 = k / spokes * TAU + gap / 2, (k + 1) / spokes * TAU - gap / 2
                outl.append(arc(0, 0, ro, a0, a1, 16) + arc(0, 0, ri, a1, a0, 8))
        outl.append(arc(0, 0, .012, 0, TAU, 12)[:-1])
        return slab(name, outl, depth, .002, mat or M['gold'], L['move'], (x, y, MZ + z), bres=1, angle=40)

    gear('barrel', .3, 90, -.34, .3)
    gear('ratchet', .22, 60, -.34, .3, M['ratchet'], z=.075, th=.02, depth=.012)
    gear('wheel_1', .2, 72, .02, -.04, spokes=4)
    gear('wheel_2', .15, 60, .3, -.3, spokes=5)
    gear('wheel_3', .13, 56, -.06, -.46, spokes=5)
    gear('wheel_4', .11, 40, .52, -.06, spokes=4)
    gear('wheel_5', .09, 36, -.6, -.4, spokes=3)
    gear('wheel_6', .14, 52, .12, .38, spokes=5)
    # спусковое колесо
    n, r = 20, .1; st = TAU / n; pts = []
    for i in range(n):
        a = i * st
        pts += [(math.cos(a) * r * .78, math.sin(a) * r * .78), (math.cos(a + st * .15) * r, math.sin(a + st * .15) * r), (math.cos(a + st * .55) * r * .8, math.sin(a + st * .55) * r * .8)]
    holes = [arc(0, 0, r * .62, k / 4 * TAU + .35, (k + 1) / 4 * TAU - .35, 10) + arc(0, 0, r * .25, (k + 1) / 4 * TAU - .35, k / 4 * TAU + .35, 6) for k in range(4)]
    slab('escape', [pts] + holes, .01, .0015, M['steel_polish'], L['move'], (.24, -.6, MZ + .028), bres=1)
    # мосты
    def bridge(name, pts, z=.05, holes=()):
        outl = [pts] + [arc(x, y, rr, 0, -TAU, 24)[:-1] for x, y, rr in holes]
        return slab(name, outl, .028, .007, M['bridge'], L['move'], (0, 0, MZ + z), bres=3, uv=(1.0, (.5, .5)), angle=40)
    bridge('bridge_a', [(-.82, .18), (-.6, .02), (-.32, -.05), (-.05, -.22), (.12, -.15), (.08, .02), (-.16, .12), (-.3, .62), (-.48, .7), (-.7, .45)])
    bridge('bridge_b', [(-.36, -.78), (-.05, -.86), (.36, -.75), (.52, -.55), (.4, -.42), (.14, -.48), (.12, -.25), (-.02, -.28), (-.16, -.52)], holes=[(.24, -.6, .06)])
    bridge('bridge_c', [(.84, .12), (.84, -.1), (.64, -.08), (.48, .18), (.43, .26), (.47, .33), (.55, .3), (.7, .14)], z=.075)
    bridge('bridge_d', [(.2, .84), (.12, .62), (.2, .5), (.34, .56), (.4, .7), (.36, .8)])
    bridge('bridge_e', [(.62, -.6), (.5, -.48), (.56, -.3), (.7, -.26), (.8, -.36), (.76, -.5)])
    # баланс
    bal = empty('balance', L['move']); bal.location = (.46, .3, MZ + .06)
    bm = bmesh.new(); bmesh.ops.create_circle(bm, segments=96, radius=.19)
    tor = bpy.data.meshes.new('t'); bm.to_mesh(tor); bm.free()
    bpy.data.meshes.remove(tor)
    bm = bmesh.new()
    # тор вручную
    R0, r0, nu, nv = .19, .016, 96, 12
    rings = []
    for i in range(nu):
        a = i / nu * TAU; ring = []
        for j in range(nv):
            b = j / nv * TAU; rr = R0 + r0 * math.cos(b)
            ring.append(bm.verts.new((math.cos(a) * rr, math.sin(a) * rr, r0 * math.sin(b))))
        rings.append(ring)
    for i in range(nu):
        for j in range(nv):
            a, b, c, d = rings[i][j], rings[(i + 1) % nu][j], rings[(i + 1) % nu][(j + 1) % nv], rings[i][(j + 1) % nv]
            bm.faces.new((a, b, c, d))
    finish(bm, 'balance_rim', M['gold_polish'], bal, smooth_angle=80)
    for k in range(2): rbox('balance_arm', .38, .022, .012, .004, M['gold_polish'], bal, rot=(0, 0, k * math.pi / 2), seg=2)
    for k in range(8):
        a = k / 8 * TAU; cyl('balance_screw', .012, .03, M['gold_polish'], bal, (math.cos(a) * .205, math.sin(a) * .205, 0), seg=16, rot=(0, math.pi / 2, a))
    cu = bpy.data.curves.new('hairspring', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .0025; cu.bevel_resolution = 1
    sp = cu.splines.new('POLY'); N = 300; sp.points.add(N - 1)
    for i in range(N):
        t = i / (N - 1); a = t * TAU * 7; rr = .03 + t * .11; sp.points[i].co = (math.cos(a) * rr, math.sin(a) * rr, .012, 1)
    hs_ob = bpy.data.objects.new('hairspring', cu); hs_ob.data.materials.append(M['blued']); link(hs_ob, L['move']); hs_ob.location = (.46, .3, MZ + .06)
    # камни и винты
    for x, y, z in ((.02, -.04, .084), (.3, -.3, .112), (-.06, -.46, .112), (.24, -.6, .112), (.46, .3, .108), (-.34, .3, .09)):
        cyl('chaton', .034, .008, M['gold_polish'], L['move'], (x, y, MZ + z), seg=32, bevel=.002)
        cyl('jewel', .021, .012, M['ruby'], L['move'], (x, y, MZ + z + .003), seg=24, bevel=.004)
    import random; random.seed(3)
    for x, y, z in ((.27, .75, .086), (.66, -.39, .086), (-.72, .42, .086), (-.5, .62, .086), (-.6, .05, .086), (.02, .04, .086), (-.26, -.74, .086), (.42, -.7, .086), (.78, .0, .11), (.7, -.06, .11)):
        cyl('screw', .03, .014, M['blued'], L['move'], (x, y, MZ + z), seg=28, bevel=.004)
        rbox('screw_slot', .05, .008, .01, 0, M['slot'], L['move'], (x, y, MZ + z + .006), rot=(0, 0, random.random() * 3))
    # надписи на мостах
    def label(name, mat, w, hgt, loc, rz):
        bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=.5)
        bmesh.ops.scale(bm, verts=bm.verts, vec=(w, hgt, 1)); lay = bm.loops.layers.uv.verify()
        for f in bm.faces:
            for l in f.loops: l[lay].uv = (l.vert.co.x / w + .5, l.vert.co.y / hgt + .5)
        return finish(bm, name, mat, L['move'], loc, rot=(0, 0, rz))
    label('sig_bridge', M['engrave_sig'], .5, .094, (.17, -.66, MZ + .0785), .12)
    label('sig_jewels', M['engrave_sig2'], .5, .094, (-.45, .42, MZ + .0785), .9)
    # ротор
    rot = empty('rotor', L['move']); rot.location = (0, 0, MZ + .13)
    outl = [arc(0, 0, .8, math.pi * .04, math.pi * .96, 64) + arc(0, 0, .08, math.pi * .96, math.pi * .04, 12)]
    for k in range(3):
        a0 = math.pi * (.12 + k * .27); a1 = a0 + math.pi * .2
        outl.append(arc(0, 0, .62, a0, a1, 20) + arc(0, 0, .2, a1, a0, 8))
    slab('rotor_plate', outl, .018, .005, M['rotor'], rot, bres=2, uv=(1.0, (.5, .5)))
    slab('rotor_weight', [arc(0, 0, .82, math.pi * .05, math.pi * .95, 64) + arc(0, 0, .66, math.pi * .95, math.pi * .05, 64)], .032, .008, M['tungsten'], rot, bres=3)
    cyl('rotor_hub', .09, .04, M['steel_polish'], rot, (0, 0, .02), seg=48, bevel=.006)
    cyl('rotor_screw', .035, .012, M['blued'], rot, (0, 0, .045), seg=28, bevel=.004)
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=.5); bmesh.ops.scale(bm, verts=bm.verts, vec=(.5, .07, 1))
    lay = bm.loops.layers.uv.verify()
    for f in bm.faces:
        for l in f.loops: l[lay].uv = (l.vert.co.x / .5 + .5, l.vert.co.y / .07 + .5)
    finish(bm, 'rotor_logo', M['engrave_rotor'], rot, (0, .72, .0195))

    # ---- ЗАДНЯЯ КРЫШКА
    lathe('caseback_ring', rnd([(.84, -.2635), (.93, -.255, .02), (.985, -.22, .01), (.98, -.19), (.88, -.19, .01), (.86, -.205), (.85, -.205)]), M['case_brushed'], L['back'])
    bm = bmesh.new(); bmesh.ops.create_circle(bm, cap_ends=True, segments=160, radius=.845)
    bmesh.ops.reverse_faces(bm, faces=bm.faces)
    lay = bm.loops.layers.uv.verify()
    for f in bm.faces:
        for l in f.loops: l[lay].uv = (-l.vert.co.x / 1.69 + .5, l.vert.co.y / 1.69 + .5)
    finish(bm, 'caseback', M['caseback'], L['back'], (0, 0, -.2635))
    bm = bmesh.new(); bmesh.ops.create_circle(bm, cap_ends=True, segments=160, radius=.85)
    finish(bm, 'caseback_inner', M['back_inner'], L['back'], (0, 0, -.204), uv=(1 / 1.7, (.5, .5)))
    return W, L, M

# ------------------------------------------------------------ ремешок
def strap(W, M, kind, metal_key):
    S = empty('STRAP', W)
    R, S0, y0, z0, Ln = 1.15, .12, 1.04, -.13, 2.6
    def pos(s):
        if s < S0: return y0 + s, z0, 0.0
        f = (s - S0) / R; return y0 + S0 + R * math.sin(f), z0 - R + R * math.cos(f), f
    if kind == 'bracelet':
        col, rp, rb = METALS[metal_key]
        for sy in (1, -1):
            s = .06
            while s < Ln:
                y, z, f = pos(s)
                for dx, w, mat, hz in ((0, .25, M['case_polish'], .085), (.265, .26, M['case_brushed'], .075), (-.265, .26, M['case_brushed'], .075)):
                    rbox('link', w, .13, hz, .02, mat, S, (dx, y * sy, z), rot=(-f * sy, 0, 0), seg=2)
                s += .145
        return S
    mat = M['leather_cognac' if kind == 'cognac' else 'leather_black' if kind == 'black' else 'rubber']
    hw0, ht, rc = .4, .035, .022
    # профиль сечения: скруглённый прямоугольник
    def section(hw):
        pts = []
        for cx, cz, a0 in ((hw - rc, ht - rc, 0), (-hw + rc, ht - rc, math.pi / 2), (-hw + rc, -ht + rc, math.pi), (hw - rc, -ht + rc, 3 * math.pi / 2)):
            for k in range(6):
                a = a0 + k / 5 * math.pi / 2; pts.append((cx + math.cos(a) * rc, cz + math.sin(a) * rc))
        return pts
    for sy in (1, -1):
        bm = bmesh.new(); rings = []; NS = 160
        uvl = bm.loops.layers.uv.verify()
        for i in range(NS + 1):
            s = i / NS * Ln; y, z, f = pos(s); taper = 1 - .12 * s / Ln; hw = hw0 * taper
            ny, nz = math.sin(f), math.cos(f)
            ring = [bm.verts.new((px, (y + ny * pz) * sy, z + nz * pz)) for px, pz in section(hw)]
            rings.append((ring, s, hw))
        n = len(rings[0][0])
        for i in range(NS):
            (ra, sa, ha), (rb, sb, hb) = rings[i], rings[i + 1]
            for j in range(n):
                q = (ra[j], ra[(j + 1) % n], rb[(j + 1) % n], rb[j])
                if sy < 0: q = q[::-1]
                fc = bm.faces.new(q)
                for l in fc.loops:
                    v = l.vert; ss = sa if v in ra else sb; hh = ha if v in ra else hb
                    l[uvl].uv = (v.co.x / (2 * hh) + .5, ss / Ln)
        for ring, _, _ in (rings[0], rings[-1]):
            try: bm.faces.new(ring if sy > 0 else ring[::-1])
            except ValueError: pass
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        finish(bm, 'strap_' + ('top' if sy > 0 else 'bot'), mat, S, smooth_angle=60)
    return S

# ------------------------------------------------------------ время на стрелках
def set_time(h, m, s):
    sec = s; mins = m + sec / 60; hrs = h % 12 + mins / 60
    bpy.data.objects['hand_h'].rotation_euler.z = -hrs / 12 * TAU
    bpy.data.objects['hand_m'].rotation_euler.z = -mins / 60 * TAU
    bpy.data.objects['hand_s'].rotation_euler.z = -sec / 60 * TAU

# ------------------------------------------------------------ рендер
def setup_render(res, samples, w=None, h=None):
    sc = scn(); sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'; sc.cycles.samples = samples; sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = .02
    sc.cycles.use_denoising = True
    try: sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    except Exception: pass
    sc.cycles.max_bounces = 10; sc.cycles.glossy_bounces = 6; sc.cycles.transmission_bounces = 10; sc.cycles.caustics_reflective = False; sc.cycles.caustics_refractive = False
    sc.render.resolution_x = w or res; sc.render.resolution_y = h or res; sc.render.resolution_percentage = 100
    sc.render.film_transparent = True
    fmt = os.environ.get('FMT', 'PNG'); sc.render.image_settings.file_format = fmt; sc.render.image_settings.color_mode = 'RGBA'
    if fmt == 'WEBP': sc.render.image_settings.quality = 88
    try: sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
    except Exception:
        try: sc.view_settings.view_transform = 'Filmic'
        except Exception: pass
    # окружение
    wd = bpy.data.worlds.new('W'); sc.world = wd
    try: wd.use_nodes = True
    except Exception: pass
    nt = wd.node_tree; bg = nt.nodes.get('Background')
    env = nt.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(os.path.join(TEX, 'studio_2k.hdr'))
    mp = nt.nodes.new('ShaderNodeMapping'); tc = nt.nodes.new('ShaderNodeTexCoord'); mp.inputs['Rotation'].default_value = (0, 0, math.radians(float(os.environ.get('ENVROT', 230))))
    nt.links.new(tc.outputs['Generated'], mp.inputs['Vector']); nt.links.new(mp.outputs[0], env.inputs['Vector'])
    nt.links.new(env.outputs['Color'], bg.inputs['Color']); bg.inputs['Strength'].default_value = .55
    # ключевой софтбокс
    # студия для часов: две вертикальные световые полосы, большой верхний софтбокс, мягкая заливка
    for nm, loc, en, sx, sy in (('stripL', (-5, .5, 3.5), 520, .7, 7), ('stripR', (5.5, .8, 2.5), 380, .7, 7),
                                ('top', (-1, 6.5, -1.5), 700, 6, 3), ('fill', (2.5, -4, 7), 160, 4, 4), ('back', (-1, 3, -4), 300, 3, 3)):
        ld = bpy.data.lights.new(nm, 'AREA'); ld.energy = en; ld.shape = 'RECTANGLE'; ld.size = sx; ld.size_y = sy
        lo = bpy.data.objects.new(nm, ld); link(lo)
        lo.location = loc; d = Vector((0, 0, 0)) - Vector(loc); lo.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()

def camera(fov=26, dist=8.0):
    cd = bpy.data.cameras.new('cam'); cd.sensor_width = 36; cd.lens = 18 / math.tan(math.radians(fov / 2)); cd.clip_start = .1
    co = bpy.data.objects.new('cam', cd); link(co); co.location = (0, 0, dist); scn().camera = co
    return co

if ARGS[0] == 'build':
    cfg = {'metal': 'steel', 'dial': 'obsidian'}
    W, L, M = build(cfg)
    S = strap(W, M, 'cognac', 'steel')
    out = os.path.join(HERE, '..', 'model'); os.makedirs(out, exist_ok=True)
    # браслет отдельно
    B = strap(W, M, 'bracelet', 'steel'); B.name = 'BRACELET'
    set_time(10, 9, 36)
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, 'meridian.glb'), export_format='GLB', export_yup=False, export_apply=True,
                              export_image_format='NONE', export_animations=False, export_draco_mesh_compression_enable=True,
                              export_draco_mesh_compression_level=7, export_draco_position_quantization=16, export_draco_normal_quantization=12,
                              export_draco_texcoord_quantization=12, export_cameras=False, export_lights=False)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'watch.blend'))
    print('BUILD OK', sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'))

elif ARGS[0] == 'render':
    name, dial, metal_key, strap_kind, view, res, samples = ARGS[1:8]
    cfg = {'metal': metal_key, 'dial': dial}
    W, L, M = build(cfg)
    if strap_kind != 'none': strap(W, M, strap_kind, metal_key)
    set_time(10, 9, 36)
    setup_render(int(res), int(samples), *( (int(res), int(int(res) * .87)) if view == 'card' else (None, None)))
    cam = camera(24 if view != 'card' else 30, 8)
    if view == 'card':
        W.rotation_euler = (math.radians(-28), math.radians(24), math.radians(-18))
    elif view == 'hero':
        W.rotation_euler = (math.radians(-16), math.radians(18), math.radians(-6))
    elif view == 'back':
        W.rotation_euler = (math.radians(12), math.radians(180 - 20), 0)
    elif view == 'move':
        for k in ('dial', 'hands', 'glass', 'back', 'case'):
            for o in L[k].children_recursive: o.hide_render = True
        W.rotation_euler = (math.radians(-20), math.radians(12), 0)
        bpy.data.objects['rotor'].rotation_euler.z = 2.3
    scn().render.filepath = os.path.join(HERE, 'out', name + ('.webp' if os.environ.get('FMT') == 'WEBP' else '.png'))
    bpy.ops.render.render(write_still=True)
    print('RENDER OK', name)
