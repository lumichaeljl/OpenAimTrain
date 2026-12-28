# Builds the first-person pistol + gloved hands and exports assets/gun.glb: blender -b --factory-startup -P tools/gun.py
# Run with `npm run gun`. Pass `-- preview.png` after the script to also render a preview.
# Axes: x right, y toward the muzzle, z up, metres; the bore sits at z = 0.
import bpy, bmesh, math, os, sys
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def material(name, rgb, metal=0.0, rough=0.5, glow=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    b.inputs["Base Color"].default_value = (*rgb, 1)
    if glow:
        b.inputs["Emission Color"].default_value = (*rgb, 1)
        b.inputs["Emission Strength"].default_value = glow
    return m


STEEL = material("steel", (0.075, 0.08, 0.09), 0.85, 0.36)
BARREL = material("barrel", (0.32, 0.33, 0.35), 1.0, 0.25)
POLY = material("polymer", (0.035, 0.037, 0.042), 0.0, 0.62)
ACCENT = material("accent", (0.95, 0.16, 0.03), 0.1, 0.45)
DOT = material("dot", (1.0, 0.25, 0.06), 0.0, 0.4, 2.0)
GLOVE = material("glove", (0.055, 0.06, 0.07), 0.0, 0.78)
PAD = material("pad", (0.17, 0.18, 0.2), 0.0, 0.7)
SLEEVE = material("sleeve", (0.42, 0.44, 0.46), 0.0, 0.9)


def select(o):
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o


def apply_all(o):
    select(o)
    for m in list(o.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)


def new_object(name, bm, mat):
    me = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    o = bpy.data.objects.new(name, me)
    scene.collection.objects.link(o)
    return o


def bevelled(o, width, segments=3):
    if width:
        m = o.modifiers.new("bevel", "BEVEL")
        m.width, m.segments, m.limit_method, m.angle_limit = width, segments, "ANGLE", math.radians(35)
    apply_all(o)
    return o


def prism(name, side, width, mat, bevel=0.0015, x=0.0):
    """Extrude a (y, z) side outline to `width` across x."""
    bm = bmesh.new()
    a = [bm.verts.new((x - width / 2, y, z)) for y, z in side]
    b = [bm.verts.new((x + width / 2, y, z)) for y, z in side]
    n = len(side)
    bm.faces.new(a)
    bm.faces.new(b[::-1])
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((a[j], a[i], b[i], b[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bevelled(new_object(name, bm, mat), bevel)


def box(name, c, s, mat, bevel=0.0008):
    (x, y, z), (w, l, h) = c, s
    return prism(name, [(y - l / 2, z - h / 2), (y + l / 2, z - h / 2), (y + l / 2, z + h / 2), (y - l / 2, z + h / 2)], w, mat, bevel, x)


def cylinder(name, y0, y1, r, z, mat, inner=0.0):
    bm = bmesh.new()
    rings = [(r, y0), (r, y1 - 0.0008), (r - 0.0008, y1)]
    if inner:
        rings += [(inner, y1), (inner, y1 - 0.02)]
    loops = [[bm.verts.new((rr * math.cos(t), y, z + rr * math.sin(t))) for t in [2 * math.pi * k / 28 for k in range(28)]] for rr, y in rings]
    for p, q in zip(loops, loops[1:]):
        for k in range(28):
            bm.faces.new((p[k], p[(k + 1) % 28], q[(k + 1) % 28], q[k]))
    bm.faces.new(loops[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return new_object(name, bm, mat)


def cut(o, cutter):
    m = o.modifiers.new("cut", "BOOLEAN")
    m.object, m.operation, m.solver = cutter, "DIFFERENCE", "EXACT"
    apply_all(o)
    bpy.data.objects.remove(cutter)


def join(name, parts):
    bpy.ops.object.select_all(action="DESELECT")
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    o = bpy.context.object
    o.name = o.data.name = name
    return o


# ---------------------------------------------------------------- slide
slide = prism("slide", [(-0.088, -0.010), (0.106, -0.010), (0.106, 0.010), (0.101, 0.0185), (-0.084, 0.0185), (-0.088, 0.015)], 0.0265, STEEL, 0.0022)
for i in range(7):  # rear serrations, raked like a competition slide
    y = -0.079 + i * 0.0058
    for sx in (-1, 1):
        cut(slide, prism("c", [(y, -0.007), (y + 0.0028, -0.007), (y + 0.0062, 0.013), (y + 0.0034, 0.013)], 0.003, STEEL, 0, sx * 0.0135))
for i in range(4):
    y = 0.072 + i * 0.0058
    for sx in (-1, 1):
        cut(slide, prism("c", [(y, -0.007), (y + 0.0028, -0.007), (y + 0.0062, 0.009), (y + 0.0034, 0.009)], 0.003, STEEL, 0, sx * 0.0135))
cut(slide, box("c", (0.009, 0.012, 0.0135), (0.022, 0.036, 0.014), STEEL, 0))  # ejection port
cut(slide, prism("c", [(0.030, 0.0165), (0.066, 0.0165), (0.066, 0.021), (0.030, 0.021)], 0.010, STEEL, 0))  # top lightening cut
parts = [slide, box("port", (0.0035, 0.012, 0.0105), (0.0165, 0.034, 0.0085), BARREL, 0.0012)]
for sx in (-1, 1):  # rear sight posts, front post, side stripe
    parts.append(box("rs", (sx * 0.0058, -0.079, 0.0215), (0.0052, 0.007, 0.0068), STEEL, 0.0006))
    parts.append(box("rd", (sx * 0.0058, -0.0828, 0.0222), (0.0022, 0.0008, 0.0022), DOT, 0))
    parts.append(prism("st", [(-0.034, -0.0035), (0.060, -0.0035), (0.063, 0.0005), (-0.031, 0.0005)], 0.0006, ACCENT, 0, sx * 0.0134))
parts.append(box("fs", (0, 0.095, 0.0212), (0.0034, 0.006, 0.0064), STEEL, 0.0005))
parts.append(box("fd", (0, 0.0917, 0.0220), (0.0022, 0.0008, 0.0024), DOT, 0))
parts.append(cylinder("sl", 0.09, 0.1065, 0.0088, 0.002, STEEL))
slide = join("Slide", parts)

# ---------------------------------------------------------------- frame
frame = prism("frame", [
    (-0.090, -0.0105), (-0.094, -0.016), (-0.086, -0.026), (-0.0795, -0.038), (-0.083, -0.060), (-0.0965, -0.122),
    (-0.050, -0.132), (-0.0375, -0.078), (-0.030, -0.052), (-0.022, -0.033), (0.040, -0.031), (0.046, -0.028), (0.098, -0.028), (0.101, -0.024), (0.101, -0.0105),
], 0.0262, POLY, 0.0045)
parts = [frame]
guard = [(-0.030, -0.052), (-0.026, -0.0605), (0.026, -0.0605), (0.036, -0.056), (0.042, -0.030), (0.0365, -0.030), (0.0315, -0.0525), (0.024, -0.0562), (-0.021, -0.0562), (-0.022, -0.045)]
parts.append(prism("guard", guard, 0.012, POLY, 0.0014))
for i in range(3):  # accessory rail
    cut(frame, box("c", (0, 0.058 + i * 0.013, -0.029), (0.04, 0.0055, 0.0055), POLY, 0))
for i in range(9):  # grip ribs, following the grip's rake
    z = -0.060 - i * 0.0072
    y = -0.0655 + (z + 0.06) * 0.215
    for sx in (-1, 1):
        parts.append(prism("rib", [(y - 0.014, z), (y + 0.015, z - 0.003), (y + 0.015, z - 0.0062), (y - 0.014, z - 0.0032)], 0.0016, POLY, 0.0005, sx * 0.0133))
parts.append(prism("trigger", [(0.006, -0.030), (0.0125, -0.030), (0.0115, -0.041), (0.0145, -0.051), (0.0105, -0.052), (0.0062, -0.042)], 0.007, ACCENT, 0.0009))
parts.append(box("stop", (-0.0137, 0.000, -0.0145), (0.0022, 0.026, 0.0042), STEEL, 0.0007))
parts.append(cylinder("barrel", 0.060, 0.112, 0.0068, 0.002, BARREL, 0.0045))
parts.append(cylinder("bore", 0.088, 0.0925, 0.0046, 0.002, POLY))
frame = join("Frame", parts)

mag = join("Mag", [
    prism("body", [(-0.0755, -0.050), (-0.047, -0.056), (-0.0585, -0.128), (-0.0895, -0.121)], 0.0165, STEEL, 0.001),
    prism("base", [(-0.0985, -0.1215), (-0.0475, -0.1325), (-0.0485, -0.1405), (-0.1015, -0.1290)], 0.0285, ACCENT, 0.0024),
])


# ---------------------------------------------------------------- hands
def sphere_template(u=16, v=10):
    verts = [(0, 0, 1)] + [(math.sin(math.pi * j / v) * math.cos(2 * math.pi * i / u), math.sin(math.pi * j / v) * math.sin(2 * math.pi * i / u), math.cos(math.pi * j / v))
                           for j in range(1, v) for i in range(u)] + [(0, 0, -1)]
    at = lambda j, i: 1 + (j - 1) * u + i % u
    faces = [(0, at(1, i), at(1, i + 1)) for i in range(u)]
    faces += [(at(j, i), at(j + 1, i), at(j + 1, i + 1), at(j, i + 1)) for j in range(1, v - 1) for i in range(u)]
    faces += [(len(verts) - 1, at(v - 1, i + 1), at(v - 1, i)) for i in range(u)]
    return verts, faces


BALL = sphere_template()


def blob(mesh, p, r, scale=(1, 1, 1)):
    verts, faces = mesh
    base = len(verts)
    verts += [(p[0] + x * r * scale[0], p[1] + y * r * scale[1], p[2] + z * r * scale[2]) for x, y, z in BALL[0]]
    faces += [tuple(base + i for i in f) for f in BALL[1]]


def limb(mesh, pts):
    """Chain of tapered round segments through [(x, y, z, r)...]."""
    for a, b in zip(pts, pts[1:]):
        pa, pb = Vector(a[:3]), Vector(b[:3])
        n = max(2, int((pb - pa).length / 0.003))
        for i in range(n + 1):
            t = i / n
            blob(mesh, pa.lerp(pb, t), a[3] + (b[3] - a[3]) * t)


def glove(name, limbs, blobs, pads, voxel=0.0016):
    mesh = ([], [])
    for l in limbs:
        limb(mesh, l)
    for p, r, s in blobs:
        blob(mesh, p, r, s)
    me = bpy.data.meshes.new(name)
    me.from_pydata(mesh[0], [], mesh[1])
    o = bpy.data.objects.new(name, me)
    scene.collection.objects.link(o)
    m = o.modifiers.new("remesh", "REMESH")
    m.mode, m.voxel_size, m.use_smooth_shade = "VOXEL", voxel, True
    m = o.modifiers.new("smooth", "SMOOTH")
    m.factor, m.iterations = 0.5, 6
    apply_all(o)
    o.data.materials.clear()
    o.data.materials.append(GLOVE)
    m = o.modifiers.new("decimate", "DECIMATE")
    m.ratio = 0.35
    apply_all(o)
    mesh = ([], [])
    for x, y, z in pads:  # moulded knuckle guards, half sunk into the back of each finger
        blob(mesh, (x, y, z), 0.0082, (0.8, 1.35, 0.86))
    me = bpy.data.meshes.new(name)
    me.from_pydata(mesh[0], [], mesh[1])
    me.materials.append(PAD)
    g = bpy.data.objects.new(name, me)
    scene.collection.objects.link(g)
    return join(name, [o, g])


def sleeve(name, a, b, r0, r1):
    """Fabric tube from wrist a to off-screen b, with soft folds and an accent cuff."""
    a, b = Vector(a), Vector(b)
    axis = (b - a).normalized()
    u = axis.orthogonal().normalized()
    v = axis.cross(u)
    bm = bmesh.new()
    rows, seg, length = 60, 40, (b - a).length
    prev = None
    faces = []
    for i in range(-1, rows + 1):
        t = max(0, i) / rows
        d = t * length
        fold = 0.0022 * math.sin(d * 150 + 1.3 * math.sin(d * 47)) * min(1, max(0, d - 0.028) * 40)
        loop = []
        for k in range(seg):
            w = 2 * math.pi * k / seg
            r = r0 + (r1 - r0) * t + fold * (0.55 + 0.45 * math.sin(w * 2 + d * 60))
            if i < 0:
                r *= 0.86  # turned-in lip at the wrist
            loop.append(bm.verts.new(a + axis * (d + (0.004 if i < 0 else 0)) + (u * math.cos(w) + v * math.sin(w)) * r))
        if prev:
            for k in range(seg):
                f = bm.faces.new((prev[k], prev[(k + 1) % seg], loop[(k + 1) % seg], loop[k]))
                faces.append((f, d))
        prev = loop
    for f, d in faces:
        f.smooth = True
        f.material_index = 1 if 0.010 < d <= 0.018 else 0
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = new_object(name, bm, SLEEVE)
    o.data.materials.append(ACCENT)
    return o


# Right hand: palm behind the grip, three fingers wrapped round the front, index on the trigger.
R = []
for z, dy, s in ((-0.066, 0.0, 1.0), (-0.0845, -0.0035, 0.97), (-0.1015, -0.0075, 0.88)):
    R.append([(0.0245, -0.078 + dy, z + 0.002, 0.0108 * s), (0.0275, -0.050 + dy, z, 0.0100 * s), (0.0215, -0.0315 + dy, z, 0.0094 * s),
              (0.003, -0.0235 + dy, z, 0.0090 * s), (-0.0165, -0.029 + dy, z, 0.0086 * s), (-0.0215, -0.044 + dy, z, 0.0078 * s)])
R.append([(0.0245, -0.074, -0.044, 0.0112), (0.0265, -0.038, -0.0425, 0.0098), (0.0215, -0.008, -0.0425, 0.0088), (0.0115, 0.0135, -0.0425, 0.0078)])
R.append([(0.006, -0.099, -0.042, 0.0130), (-0.0145, -0.083, -0.031, 0.0118), (-0.0225, -0.056, -0.0245, 0.0100), (-0.0235, -0.026, -0.0225, 0.0084)])
R.append([(0.022, -0.122, -0.092, 0.0235), (0.036, -0.170, -0.120, 0.0250), (0.045, -0.200, -0.137, 0.0260)])
right = glove("rh", R, [
    ((0.0185, -0.090, -0.062), 0.020, (0.85, 1.15, 1.35)), ((0.0165, -0.098, -0.084), 0.022, (0.9, 1.1, 1.2)),
    ((0.008, -0.101, -0.054), 0.0175, (1, 0.95, 1)), ((0.019, -0.112, -0.090), 0.022, (0.95, 1.1, 1.05)),
], [(0.0318, -0.066 - i * 0.004, -0.066 - i * 0.018) for i in range(3)] + [(0.0312, -0.056, -0.0435)])
right_arm = sleeve("rs", (0.034, -0.160, -0.114), (0.115, -0.46, -0.285), 0.0295, 0.050)

# Left hand: wraps over the right fingers from the other side, thumb riding forward along the frame.
L = []
for z, dy, s in ((-0.0725, 0.004, 1.0), (-0.0900, 0.0, 1.0), (-0.1070, -0.004, 0.95), (-0.1220, -0.009, 0.84)):
    L.append([(-0.0405, -0.046 + dy, z + 0.003, 0.0112 * s), (-0.0390, -0.019 + dy, z, 0.0103 * s), (-0.0230, -0.0065 + dy, z - 0.001, 0.0098 * s),
              (0.004, -0.0040 + dy, z - 0.001, 0.0093 * s), (0.0275, -0.0115 + dy, z, 0.0088 * s), (0.0375, -0.028 + dy, z, 0.0078 * s)])
L.append([(-0.040, -0.082, -0.060, 0.0140), (-0.0375, -0.056, -0.040, 0.0122), (-0.0305, -0.018, -0.0245, 0.0100), (-0.0255, 0.018, -0.0215, 0.0084)])
L.append([(-0.050, -0.098, -0.098, 0.0230), (-0.080, -0.150, -0.128, 0.0245), (-0.098, -0.178, -0.144, 0.0255)])
left = glove("lh", L, [
    ((-0.0400, -0.062, -0.082), 0.0195, (0.72, 1.35, 1.5)), ((-0.0430, -0.080, -0.090), 0.0215, (0.85, 1.15, 1.2)),
    ((-0.0400, -0.078, -0.066), 0.0170, (0.9, 1.1, 1)),
], [(-0.0456, -0.029 - i * 0.0043, -0.071 - i * 0.0168) for i in range(4)])
left_arm = sleeve("ls", (-0.074, -0.142, -0.123), (-0.255, -0.42, -0.30), 0.0290, 0.050)

right = join("HandR", [right, right_arm])
left = join("HandL", [left, left_arm])

# ---------------------------------------------------------------- shading + baked ambient occlusion
print('MODELLED', flush=True)
objs = [slide, frame, mag, right, left]
for o in objs:
    if o in (slide, frame, mag):  # vertex AO needs vertices: break up long flat faces
        bm = bmesh.new()
        bm.from_mesh(o.data)
        for _ in range(3):
            long = [e for e in bm.edges if e.calc_length() > 0.009]
            bmesh.ops.subdivide_edges(bm, edges=long, cuts=1, use_grid_fill=True)
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
        bm.to_mesh(o.data)
        bm.free()
    select(o)
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(38))
    apply_all(o)
    o.data.color_attributes.new("AO", "BYTE_COLOR", "CORNER")

scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 48
scene.world = bpy.data.worlds.new("w")
scene.world.light_settings.distance = 0.05
for o in objs:
    select(o)
    bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
    for c in o.data.color_attributes["AO"].data:  # keep creases readable instead of black
        g = 0.22 + 0.78 * c.color[0] ** 1.2
        c.color = (g, g, g, 1)

print("BAKED", flush=True)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.export_scene.gltf(filepath=os.path.join(ROOT, "assets", "gun.glb"), export_format="GLB", use_selection=True,
                          export_yup=True, export_vertex_color="ACTIVE", export_apply=True)
print("TRIS", sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs))

if "--" in sys.argv:
    out = os.path.abspath(sys.argv[sys.argv.index("--") + 1])
    for m in bpy.data.materials:  # show the AO in the preview the way the game multiplies it
        nt = m.node_tree
        if not nt or "Principled BSDF" not in nt.nodes:
            continue
        b = nt.nodes["Principled BSDF"]
        a, mix = nt.nodes.new("ShaderNodeVertexColor"), nt.nodes.new("ShaderNodeMix")
        a.layer_name = "AO"
        mix.data_type, mix.blend_type = "RGBA", "MULTIPLY"
        mix.inputs["Factor"].default_value = 1
        mix.inputs[6].default_value = b.inputs["Base Color"].default_value
        nt.links.new(a.outputs["Color"], mix.inputs[7])
        nt.links.new(mix.outputs[2], b.inputs["Base Color"])
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes.get("Background") or scene.world.node_tree.nodes.new("ShaderNodeBackground")
    bg.inputs[0].default_value = (0.55, 0.58, 0.62, 1)
    for loc, e, s in (((-0.6, -0.3, 0.9), 14, 0.5), ((0.8, 0.6, 0.5), 9, 0.4)):
        l = bpy.data.lights.new("l", "AREA")
        l.energy, l.size = e, s
        lo = bpy.data.objects.new("l", l)
        lo.location = loc
        lo.rotation_euler = (Vector((0, 0, -0.05)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        scene.collection.objects.link(lo)
    cam = bpy.data.cameras.new("c")
    co = bpy.data.objects.new("c", cam)
    scene.collection.objects.link(co)
    scene.camera = co
    scene.cycles.samples = 24
    scene.render.resolution_x, scene.render.resolution_y = 900, 640
    for i, (loc, at, lens) in enumerate((((-0.115, -0.33, 0.125), (0.0, 0.2, -0.075), 34), ((-0.42, 0.10, 0.08), (0, -0.04, -0.06), 50), ((0.36, 0.22, 0.1), (0, -0.04, -0.06), 50))):
        co.location = loc
        co.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        cam.lens = lens
        scene.render.filepath = out.replace(".png", f"{i}.png")
        bpy.ops.render.render(write_still=True)
