# Builds the first-person pistol and the hands holding it and exports assets/gun.glb: blender -b --factory-startup -P tools/gun.py
# Pass `-- preview.png` after the script to also render a preview.
# Axes: x right, y toward the muzzle, z up, metres; the bore sits at z = 0.
import bpy, bmesh, json, math, os, sys
from mathutils import Matrix, Quaternion, Vector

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
FINGERS = {f: [f"{f}-finger-{p}" for p in ("metacarpal", "phalanx-proximal", "phalanx-intermediate", "phalanx-distal")] for f in ("index", "middle", "ring", "pinky")}
FINGERS["thumb"] = [f"thumb-{p}" for p in ("metacarpal", "phalanx-proximal", "phalanx-distal")]


HAND = json.load(open(os.path.join(ROOT, "tools", "hand.json")))  # a right hand: fingers along -z, back of the hand +x, thumb +y


def hand(name, place, turn, elbow, bends, folds, mirror=False, trim=None):
    """bends: finger -> (flex, sideways, twist) in degrees for each joint from the palm out.
    folds: points where bending pinches the skin, to smooth over. trim: (point, normal) of a plane nothing may bulge past."""
    rest = {j: Matrix(m) for j, m in HAND["rest"].items()}
    now = {"wrist": Matrix.LocRotScale(Vector(place), Quaternion(turn), None) @ rest["wrist"]}
    for finger, chain in FINGERS.items():
        parent = "wrist"
        for j, (flex, side, twist) in zip(chain, bends[finger]):
            now[j] = now[parent] @ rest[parent].inverted() @ rest[j] @ Matrix.Rotation(math.radians(side), 4, "Y") @ Matrix.Rotation(math.radians(-flex), 4, "X") @ Matrix.Rotation(math.radians(twist), 4, "Z")
            parent = j
    wrist = now["wrist"].translation
    y = (now["wrist"] @ rest["wrist"].inverted() @ rest["forearm"]).col[1].xyz
    z = (wrist - Vector(elbow)).normalized()
    x = y.cross(z).normalized()
    now["forearm"] = Matrix.Translation(wrist) @ Matrix((x, z.cross(x), z)).transposed().to_4x4()
    move = {j: now[j] @ rest[j].inverted() for j in now}

    bm = bmesh.new()
    flip = Matrix.Diagonal((-1 if mirror else 1, 1, 1))
    verts = [bm.verts.new(flip @ sum((move[j] @ Vector(v) * w for j, w in skin.items()), Vector())) for v, skin in zip(HAND["verts"], HAND["skin"])]
    for f in HAND["faces"]:
        bm.faces.new([verts[i] for i in (reversed(f) if mirror else f)])
    bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary])  # the remesh needs a closed shape
    o = new_object(name, bm, GLOVE)
    o.modifiers.new("smooth", "SUBSURF").levels = 1
    apply_all(o)
    if trim:
        soft = 0.005
        for v in o.data.vertices:
            d = (v.co - Vector(trim[0])).dot(Vector(trim[1])) + soft
            if d > 0:
                v.co -= Vector(trim[1]) * (d - soft * (1 - math.exp(-d / soft)))
    m = o.modifiers.new("fuse", "REMESH")  # joins skin that passes through itself, so a fold can be smoothed away
    m.mode, m.voxel_size, m.use_smooth_shade = "VOXEL", 0.0012, True
    apply_all(o)
    near = o.vertex_groups.new(name="folds")
    for v in o.data.vertices:
        w = max(1 - (v.co - Vector(p)).length / 0.022 for p in folds)
        if w > 0:
            near.add([v.index], min(1, w * 2), "REPLACE")
    for group, rounds in ("folds", 120), ("", 5):
        m = o.modifiers.new("smooth", "SMOOTH")
        m.factor, m.iterations, m.vertex_group = 0.5, rounds, group
    o.modifiers.new("lighten", "DECIMATE").ratio = 0.18
    apply_all(o)
    o.vertex_groups.clear()
    cuff = wrist + (Vector(elbow) - wrist).normalized() * 0.06
    return join(name, [o, sleeve("sleeve", flip @ cuff, flip @ Vector(elbow), 0.041, 0.058)])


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


# These angles were fitted so the palms and fingers rest on the gun without sinking in. A different grip shape needs new ones.
right = hand("HandR", (0.0008, -0.1597, -0.0786), (0.6446, 0.7463, -0.1431, -0.0836), (0.085, -0.46, -0.24), {
    "index": [(0, 0, 0), (7, -19, 0), (-2, 0, 0), (11, 0, 0)],
    "middle": [(0, 0, 0), (16, -10, 0), (49, 0, 0), (60, 0, 0)],
    "ring": [(0, 0, 0), (31, 3, 0), (46, 0, 0), (41, 0, 0)],
    "pinky": [(0, 0, 0), (15, 17, 0), (38, 0, 0), (34, 0, 0)],
    "thumb": [(25, 10, 26), (9, 0, 0), (6, 0, 0)],
}, [(-0.0017, -0.0851, -0.0276), (0.0028, -0.0891, -0.0251)])
# The left hand is posed as a right hand on a mirrored gun.
left = hand("HandL", (0.0491, -0.1237, -0.0757), (0.7378, 0.6749, 0.0066, -0.0106), (0.215, -0.42, -0.24), {
    "index": [(0, 0, 0), (34, -27, 0), (18, 0, 0), (38, 0, 0)],
    "middle": [(0, 0, 0), (47, 3, 0), (30, 0, 0), (12, 0, 0)],
    "ring": [(0, 0, 0), (52, 8, 0), (33, 0, 0), (-4, 0, 0)],
    "pinky": [(0, 0, 0), (57, 22, 0), (9, 0, 0), (-4, 0, 0)],
    "thumb": [(35, -31, 18), (-20, 0, 0), (-18, 0, 0)],
}, [(-0.0453, -0.0238, -0.0446), (-0.0444, -0.0405, -0.0442), (-0.0417, -0.0505, -0.0420)], mirror=True,
    trim=((-0.1473, -0.3578, 0.0938), (-0.9532, 0.3003, 0.0351)))  # seen from the player's eye, the knuckles stay behind the thumb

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
