import bpy
import bmesh
import math
import os
from PIL import Image, ImageDraw
from mathutils import Vector, Euler

os.makedirs("public/models", exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_eye_texture():
    size = 256
    img = Image.new("RGB", (size, size), (252, 251, 249))
    draw = ImageDraw.Draw(img)
    cx, cy = size // 2, size // 2

    # Subtle sclera shadow near outer rim
    for r in range(92, 74, -1):
        t = (r - 74) / 18
        v = int(226 + 26 * t)
        draw.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(v, v - 2, v - 3))

    # Rich emerald-amber iris
    iris_r = 74
    for r in range(iris_r, 0, -1):
        t = r / iris_r
        if t > 0.87:
            col = (16, 44, 34)
        elif t > 0.44:
            k = (t - 0.44) / 0.43
            col = (
                int(22 * k + 54 * (1 - k)),
                int(156 * k + 206 * (1 - k)),
                int(114 * k + 132 * (1 - k)),
            )
        else:
            k = t / 0.44
            col = (
                int(54 * k + 244 * (1 - k)),
                int(206 * k + 190 * (1 - k)),
                int(132 * k + 68 * (1 - k)),
            )
        draw.ellipse((cx - r, cy - r, cx + r, cy + r), fill=col)

    for a_deg in range(0, 360, 5):
        ang = math.radians(a_deg)
        draw.line(
            (
                cx + math.cos(ang) * 26,
                cy + math.sin(ang) * 26,
                cx + math.cos(ang) * (iris_r - 4),
                cy + math.sin(ang) * (iris_r - 4),
            ),
            fill=(248, 238, 190),
            width=1,
        )

    pup_r = 35
    draw.ellipse((cx - pup_r, cy - pup_r, cx + pup_r, cy + pup_r), fill=(10, 12, 16))
    # Crisp dual catchlights
    draw.ellipse((cx - 27, cy - 29, cx - 7, cy - 9), fill=(255, 255, 255))
    draw.ellipse((cx + 9, cy + 9, cx + 19, cy + 19), fill=(245, 250, 255))

    path = os.path.abspath("public/textures/sam_eye_atlas.jpg")
    img.save(path, "JPEG", quality=92)
    return path


def make_vertex_mat(name, roughness=0.72, metallic=0.0, sheen=0.82, coat=0.0):
    """Smooth vertex-color material with zero broken bump/normal maps."""
    mat = bpy.data.materials.new(name=name)
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Sheen Weight" in bsdf.inputs:
        bsdf.inputs["Sheen Weight"].default_value = sheen
    if "Sheen Roughness" in bsdf.inputs:
        bsdf.inputs["Sheen Roughness"].default_value = 0.55
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat

    vcol = nt.nodes.new("ShaderNodeVertexColor")
    vcol.layer_name = "Col"
    nt.links.new(vcol.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_eye_mat(tex_path):
    mat = bpy.data.materials.new(name="Sam_Eye")
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = 0.04
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 1.0
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(tex_path)
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def smoothstep(e0, e1, x):
    t = max(0.0, min(1.0, (x - e0) / (e1 - e0)))
    return t * t * (3.0 - 2.0 * t)


def assign_vertex_colors(mesh, color_fn):
    ca = mesh.color_attributes.new(name="Col", type="BYTE_COLOR", domain="CORNER")
    for poly in mesh.polygons:
        for li in poly.loop_indices:
            vco = mesh.vertices[mesh.loops[li].vertex_index].co
            col = color_fn(vco)
            ca.data[li].color = (col[0], col[1], col[2], 1.0)


def make_part(name, center, radii, segs=22, rings=16, rot=(0, 0, 0), deform_fn=None, mat=None, color_fn=None):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=1.0)
    uv_layer = bm.loops.layers.uv.verify()
    rmat = Euler(rot, "XYZ").to_matrix().to_4x4()
    cvec = Vector(center)
    for v in bm.verts:
        p = Vector((v.co.x * radii[0], v.co.y * radii[1], v.co.z * radii[2]))
        if deform_fn:
            p = deform_fn(p, v.co)
        v.co = rmat @ p + cvec
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    for f in bm.faces:
        f.smooth = True
        for l in f.loops:
            n = (l.vert.co - cvec).normalized() if (l.vert.co - cvec).length > 1e-6 else Vector((0, 0, 1))
            l[uv_layer].uv = (
                0.5 + math.atan2(n.x, n.y) / (2 * math.pi),
                0.5 + math.asin(max(-1, min(1, n.z))) / math.pi,
            )
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    if mat:
        obj.data.materials.append(mat)
    if color_fn is not None:
        assign_vertex_colors(mesh, color_fn)
    return obj


def make_capsule_limb(name, p0, p1, r0, r1, segs=20, rings=16, mat=None, color_fn=None):
    bm = bmesh.new()
    v0 = Vector(p0)
    v1 = Vector(p1)
    axis = v1 - v0
    length = axis.length
    quat = axis.normalized().to_track_quat("Z", "Y")
    rmat = quat.to_matrix().to_4x4()
    mid = (v0 + v1) * 0.5

    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=1.0)
    uv_layer = bm.loops.layers.uv.verify()
    for v in bm.verts:
        t = (v.co.z + 1.0) * 0.5
        r = r0 * (1.0 - t) + r1 * t
        local = Vector((v.co.x * r, v.co.y * r, t * length + (v.co.z * min(r0, r1) * 0.42)))
        v.co = v0 + (rmat @ local)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    for f in bm.faces:
        f.smooth = True
        for l in f.loops:
            n = (l.vert.co - mid).normalized() if (l.vert.co - mid).length > 1e-6 else Vector((0, 0, 1))
            l[uv_layer].uv = (
                0.5 + math.atan2(n.x, n.y) / (2 * math.pi),
                0.5 + math.asin(max(-1, min(1, n.z))) / math.pi,
            )

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    if mat:
        obj.data.materials.append(mat)
    if color_fn is not None:
        assign_vertex_colors(mesh, color_fn)
    return obj


def make_spline_tail(name, mat, ginger, cream, espresso):
    """One continuous, smooth, plush curved fox tail (no stacked spheres!)."""
    pts = [
        (0.02, 0.16, 0.42, 0.068, ginger),
        (0.08, 0.24, 0.44, 0.092, ginger),
        (0.15, 0.32, 0.49, 0.114, cream),
        (0.22, 0.39, 0.56, 0.124, ginger),
        (0.28, 0.44, 0.65, 0.122, ginger),
        (0.33, 0.46, 0.74, 0.110, espresso),
        (0.36, 0.46, 0.83, 0.086, cream),
        (0.37, 0.45, 0.90, 0.052, cream),
    ]
    segs = 20
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.verify()
    ring_verts = []
    ring_cols = []

    for i, (px, py, pz, rad, col) in enumerate(pts):
        p = Vector((px, py, pz))
        if i < len(pts) - 1:
            tang = (Vector(pts[i + 1][:3]) - p).normalized()
        else:
            tang = (p - Vector(pts[i - 1][:3])).normalized()
        q = tang.to_track_quat("Z", "Y").to_matrix()
        rv = []
        for s in range(segs):
            a = 2.0 * math.pi * s / segs
            v = bm.verts.new(p + q @ Vector((math.cos(a) * rad, math.sin(a) * rad, 0)))
            rv.append(v)
        ring_verts.append(rv)
        ring_cols.append(col)

    # Cap start & rounded fluffy end
    start_cap = bm.verts.new(Vector((0.0, 0.14, 0.41)))
    p_last = Vector(pts[-1][:3])
    tang_end = (p_last - Vector(pts[-2][:3])).normalized()
    q_end = tang_end.to_track_quat("Z", "Y").to_matrix()
    tip_ring = [bm.verts.new(p_last + q_end @ Vector((math.cos(2 * math.pi * s / segs) * 0.028, math.sin(2 * math.pi * s / segs) * 0.028, 0.026))) for s in range(segs)]
    end_cap = bm.verts.new(p_last + q_end @ Vector((0, 0, 0.036)))

    for s in range(segs):
        ns = (s + 1) % segs
        bm.faces.new((start_cap, ring_verts[0][ns], ring_verts[0][s]))
        bm.faces.new((ring_verts[-1][s], ring_verts[-1][ns], tip_ring[ns], tip_ring[s]))
        bm.faces.new((tip_ring[s], tip_ring[ns], end_cap))

    for i in range(len(ring_verts) - 1):
        for s in range(segs):
            ns = (s + 1) % segs
            bm.faces.new((ring_verts[i][s], ring_verts[i][ns], ring_verts[i + 1][ns], ring_verts[i + 1][s]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    for f in bm.faces:
        f.smooth = True
        for l in f.loops:
            l[uv_layer].uv = (0.5, 0.5)

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)

    def tail_color(co):
        # Smooth interpolation along tail Z/Y
        if co.z < 0.46:
            return ginger
        elif co.z < 0.54:
            return ginger.lerp(cream, smoothstep(0.46, 0.54, co.z))
        elif co.z < 0.64:
            return cream.lerp(ginger, smoothstep(0.54, 0.64, co.z))
        elif co.z < 0.76:
            return ginger.lerp(espresso, smoothstep(0.68, 0.76, co.z))
        else:
            return espresso.lerp(cream, smoothstep(0.77, 0.85, co.z))

    assign_vertex_colors(mesh, tail_color)
    return obj


def build_sam():
    clear_scene()
    eye_tex_path = make_eye_texture()

    mat_fur = make_vertex_mat("Sam_Fur", roughness=0.72, sheen=0.85)
    mat_cloth = make_vertex_mat("Sam_Cloth", roughness=0.68, sheen=0.45)
    mat_shoe = make_vertex_mat("Sam_Sneaker", roughness=0.38, coat=0.25)
    mat_gloss = make_vertex_mat("Sam_Gloss", roughness=0.14, coat=0.9)
    mat_eye = make_eye_mat(eye_tex_path)

    ginger = Vector((0.92, 0.40, 0.14))
    cream = Vector((0.99, 0.94, 0.85))
    espresso = Vector((0.18, 0.12, 0.11))
    blush = Vector((0.98, 0.52, 0.54))
    ear_pink = Vector((0.98, 0.80, 0.76))

    # Outfit Palette
    hoodie_teal = Vector((0.14, 0.49, 0.76))
    hoodie_cream = Vector((0.97, 0.94, 0.88))
    hoodie_coral = Vector((0.95, 0.39, 0.21))
    denim_blue = Vector((0.17, 0.25, 0.45))
    denim_cuff = Vector((0.26, 0.38, 0.62))
    belt_brown = Vector((0.42, 0.23, 0.11))
    belt_gold = Vector((0.92, 0.74, 0.22))
    shoe_red = Vector((0.90, 0.23, 0.20))
    shoe_white = Vector((0.96, 0.96, 0.97))

    parts = []

    # 1. HEAD (Big lovable Pixar head, plush cheeks, soft protruding snout)
    def head_deform(p, u):
        if u.z < 0.14:
            p.x *= 1.13
        else:
            p.x *= (1.0 - 0.11 * ((u.z - 0.14) / 0.86))
        if u.y < -0.1:
            snout_w = math.exp(-((u.x * 2.1) ** 2 + ((u.z + 0.24) * 2.2) ** 2))
            p.y -= 0.088 * snout_w
            p.z -= 0.010 * snout_w
        for ex in [-0.40, 0.40]:
            d2 = (u.x - ex) ** 2 + (u.z - 0.10) ** 2
            if u.y < -0.35 and d2 < 0.16:
                p.y += 0.024 * (1.0 - d2 / 0.16)
        return p

    def head_color(co):
        c = ginger.copy()
        cheek_m = smoothstep(1.12, 1.00, co.z) * smoothstep(0.03, -0.09, co.y)
        muzzle_m = smoothstep(0.11, 0.04, abs(co.x)) * smoothstep(1.15, 1.05, co.z) * smoothstep(-0.14, -0.24, co.y)
        c = c.lerp(cream, max(cheek_m, muzzle_m) * 0.97)
        bd = (Vector((abs(co.x), co.y, co.z)) - Vector((0.17, -0.19, 1.00))).length
        if bd < 0.085:
            c = c.lerp(blush, (1.0 - bd / 0.085) * 0.40)
        return c

    head = make_part("Part_Head", (0, 0.0, 1.08), (0.265, 0.24, 0.24), segs=30, rings=22, deform_fn=head_deform, mat=mat_fur, color_fn=head_color)
    parts.append((head, "Head"))

    # Soft swept hair tufts on top of head
    for ti, (tx, tz, rx, ry, rz, rot_z) in enumerate([
        (-0.025, 1.305, 0.036, 0.068, 0.032, 0.22),
        (0.015, 1.312, 0.042, 0.075, 0.036, -0.12),
        (0.045, 1.298, 0.032, 0.058, 0.028, -0.35),
    ]):
        tuft = make_part(f"Part_HairTuft_{ti}", (tx, -0.04, tz), (rx, ry, rz), segs=12, rings=8, rot=(-0.55, 0, rot_z), mat=mat_fur, color_fn=lambda _: ginger)
        parts.append((tuft, "Head"))

    # 2. ROUNDED PLUSH FOX-PANDA EARS
    def ear_deform(p, u):
        t = (u.z + 1.0) * 0.5
        taper = max(0.32, 1.0 - 0.62 * (t ** 1.2))
        p.x *= taper
        p.y *= taper * 0.65
        if u.y < 0:
            p.y *= 0.55
        return p

    for side, bname in [(-1, "EarR"), (1, "EarL")]:
        eo = make_part(
            f"Part_EarOuter_{bname}",
            (side * 0.195, 0.0, 1.325),
            (0.095, 0.058, 0.145),
            segs=18, rings=14,
            rot=(0.06, side * 0.44, side * -0.10),
            deform_fn=ear_deform,
            mat=mat_fur,
            color_fn=lambda co: ginger.lerp(espresso, smoothstep(1.36, 1.44, co.z)),
        )
        parts.append((eo, f"{bname}_Grad"))

        ei = make_part(
            f"Part_EarInner_{bname}",
            (side * 0.192, -0.030, 1.315),
            (0.056, 0.020, 0.098),
            segs=14, rings=10,
            rot=(0.06, side * 0.44, side * -0.10),
            deform_fn=ear_deform,
            mat=mat_fur,
            color_fn=lambda _: ear_pink,
        )
        parts.append((ei, f"{bname}_Grad"))

    # 3. BIG GLOSSY EYES + FRIENDLY ARCHED LASHES & BROWS
    for side, ename in [(-1, "EyeR"), (1, "EyeL")]:
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=26, v_segments=20, radius=0.073)
        uv_layer = bm.loops.layers.uv.verify()
        center = Vector((side * 0.102, -0.202, 1.104))
        for v in bm.verts:
            v.co.y *= 0.78
            v.co += center
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        for f in bm.faces:
            f.smooth = True
            for l in f.loops:
                n = (l.vert.co - center).normalized()
                u = 0.5 + n.x * 0.48
                v_uv = 0.5 + n.z * 0.48
                if n.y > 0.0:
                    u, v_uv = 0.04, 0.04
                l[uv_layer].uv = (max(0.01, min(0.99, u)), max(0.01, min(0.99, v_uv)))
        emesh = bpy.data.meshes.new(f"Part_{ename}")
        bm.to_mesh(emesh)
        bm.free()
        eobj = bpy.data.objects.new(f"Part_{ename}", emesh)
        bpy.context.collection.objects.link(eobj)
        eobj.data.materials.append(mat_eye)
        assign_vertex_colors(emesh, lambda _: Vector((1.0, 1.0, 1.0)))
        parts.append((eobj, ename))

        def arch_deform(p, u):
            p.z -= (u.x ** 2) * 0.016
            return p

        lash = make_part(
            f"Part_Lash_{ename}",
            (side * 0.102, -0.214, 1.164),
            (0.068, 0.022, 0.011),
            segs=14, rings=8,
            rot=(0.12, 0, 0),
            deform_fn=arch_deform,
            mat=mat_fur,
            color_fn=lambda _: espresso,
        )
        parts.append((lash, "Head"))

        brow = make_part(
            f"Part_Brow_{ename}",
            (side * 0.104, -0.214, 1.202),
            (0.042, 0.011, 0.009),
            segs=12, rings=8,
            rot=(0.05, 0, side * -0.06),
            deform_fn=arch_deform,
            mat=mat_fur,
            color_fn=lambda _: espresso,
        )
        parts.append((brow, "Head"))

    # 4. GLOSSY NOSE + CLEAR HAPPY SMILE + TEETH/TONGUE + SUBTLE WHISKERS
    def nose_deform(p, u):
        if u.z < 0:
            p.x *= 0.65
        return p
    nose = make_part("Part_Nose", (0, -0.310, 1.034), (0.036, 0.026, 0.024), segs=16, rings=12, deform_fn=nose_deform, mat=mat_gloss, color_fn=lambda _: Vector((0.18, 0.08, 0.10)))
    parts.append((nose, "Head"))

    def smile_deform(p, u):
        p.z += (u.x ** 2) * 0.024
        return p
    mouth_in = make_part("Part_MouthIn", (0, -0.285, 0.978), (0.058, 0.018, 0.011), segs=16, rings=8, deform_fn=smile_deform, mat=mat_fur, color_fn=lambda _: Vector((0.36, 0.08, 0.12)))
    parts.append((mouth_in, "Head"))

    teeth = make_part("Part_Teeth", (0, -0.270, 0.980), (0.036, 0.008, 0.006), segs=12, rings=6, mat=mat_gloss, color_fn=lambda _: Vector((0.98, 0.98, 0.96)))
    parts.append((teeth, "Head"))

    tongue = make_part("Part_Tongue", (0, -0.264, 0.966), (0.030, 0.028, 0.007), segs=12, rings=8, rot=(0.1, 0, 0), mat=mat_fur, color_fn=lambda _: Vector((0.94, 0.42, 0.48)))
    parts.append((tongue, "Jaw"))

    chin = make_part("Part_Chin", (0, -0.225, 0.948), (0.066, 0.052, 0.024), segs=16, rings=10, mat=mat_fur, color_fn=lambda _: cream)
    parts.append((chin, "Jaw"))

    # Short whiskers extending cleanly past the cheek silhouette
    for side, sname in [(-1, "R"), (1, "L")]:
        for wi, dz in enumerate([-0.005, 0.006, 0.017]):
            w = make_part(
                f"Part_Whisker_{sname}_{wi}",
                (side * 0.242, -0.215, 1.008 + dz),
                (0.038, 0.0018, 0.0018),
                segs=8, rings=6,
                rot=(0, side * (0.04 + wi * 0.06), side * 0.20),
                mat=mat_fur,
                color_fn=lambda _: Vector((0.98, 0.96, 0.93)),
            )
            parts.append((w, "Head"))

    # 5. NECK + VARSITY HOODIE JACKET + CRISP BUTTONS/POCKET/BELT + DENIM SHORTS!
    neck = make_part("Part_Neck", (0, -0.01, 0.89), (0.092, 0.088, 0.062), segs=18, rings=10, mat=mat_fur, color_fn=lambda _: cream)
    parts.append((neck, "Chest"))

    def hoodie_deform(p, u):
        t = (u.z + 1.0) * 0.5
        s = 1.08 - 0.24 * t + 0.08 * math.sin(t * math.pi)
        p.x *= s
        p.y *= s
        if u.y < 0:
            p.y -= 0.02 * (1.0 - t)
        return p

    hoodie_body = make_part(
        "Part_HoodieBody",
        (0, 0.0, 0.65),
        (0.232, 0.202, 0.242),
        segs=28, rings=20,
        deform_fn=hoodie_deform,
        mat=mat_cloth,
        color_fn=lambda co: hoodie_cream if co.z < 0.465 else hoodie_teal,
    )
    parts.append((hoodie_body, "Pelvis_Chest"))

    # Crisp snap buttons along front hoodie curve + varsity chest badge
    for bi, (bz, by) in enumerate([(0.54, -0.228), (0.63, -0.225), (0.72, -0.208), (0.80, -0.175)]):
        btn = make_part(f"Part_Btn_{bi}", (0, by, bz), (0.014, 0.008, 0.014), segs=10, rings=6, mat=mat_gloss, color_fn=lambda _: hoodie_cream)
        parts.append((btn, "Pelvis_Chest"))

    pocket_badge = make_part("Part_VarsityBadge", (0.095, -0.175, 0.72), (0.042, 0.022, 0.045), segs=14, rings=8, rot=(0.15, 0.35, 0), mat=mat_cloth, color_fn=lambda _: hoodie_coral)
    parts.append((pocket_badge, "Chest"))

    hood_collar = make_part("Part_HoodCollar", (0, 0.01, 0.865), (0.148, 0.135, 0.052), segs=22, rings=12, rot=(0.22, 0, 0), mat=mat_cloth, color_fn=lambda _: hoodie_coral)
    parts.append((hood_collar, "Chest"))

    hood_back = make_part("Part_HoodBack", (0, 0.115, 0.87), (0.145, 0.085, 0.085), segs=18, rings=12, rot=(-0.4, 0, 0), mat=mat_cloth, color_fn=lambda _: hoodie_teal)
    parts.append((hood_back, "Chest"))

    # Denim shorts pelvis + crisp belt + brass buckle!
    shorts_hip = make_part(
        "Part_ShortsHip",
        (0, 0.0, 0.425),
        (0.225, 0.195, 0.112),
        segs=24, rings=14,
        mat=mat_cloth,
        color_fn=lambda _: denim_blue,
    )
    parts.append((shorts_hip, "Pelvis"))

    belt = make_part("Part_Belt", (0, -0.005, 0.468), (0.222, 0.192, 0.024), segs=24, rings=8, mat=mat_gloss, color_fn=lambda _: belt_brown)
    parts.append((belt, "Pelvis"))

    buckle = make_part("Part_Buckle", (0, -0.196, 0.468), (0.036, 0.015, 0.028), segs=12, rings=8, mat=mat_gloss, color_fn=lambda _: belt_gold)
    parts.append((buckle, "Pelvis"))

    # 6. SLEEVED ARMS & PLUSH PAWS
    for side, sname in [(-1, "R"), (1, "L")]:
        sleeve = make_capsule_limb(
            f"Part_Sleeve_{sname}",
            (side * 0.190, 0.0, 0.785),
            (side * 0.275, -0.032, 0.565),
            0.084, 0.072,
            segs=18, rings=14,
            mat=mat_cloth,
            color_fn=lambda co: hoodie_teal if co.z < 0.60 else hoodie_cream,
        )
        parts.append((sleeve, f"Arm{sname}_Grad"))

        forearm = make_capsule_limb(
            f"Part_Arm_{sname}",
            (side * 0.268, -0.028, 0.585),
            (side * 0.318, -0.058, 0.435),
            0.058, 0.052,
            segs=18, rings=14,
            mat=mat_fur,
            color_fn=lambda co: ginger.lerp(espresso, smoothstep(0.54, 0.45, co.z)),
        )
        parts.append((forearm, f"Arm{sname}_Grad"))

        paw = make_part(
            f"Part_Hand_{sname}",
            (side * 0.324, -0.070, 0.402),
            (0.060, 0.066, 0.052),
            segs=16, rings=12,
            mat=mat_fur,
            color_fn=lambda _: espresso,
        )
        parts.append((paw, f"Hand{sname}"))

        for fi, (dx, dy, dz) in enumerate([(-0.024, -0.042, -0.022), (0.0, -0.050, -0.022), (0.024, -0.042, -0.022), (-side * 0.042, -0.016, 0.008)]):
            fg = make_part(
                f"Part_Finger_{sname}_{fi}",
                (side * 0.324 + dx, -0.070 + dy, 0.402 + dz),
                (0.016, 0.022, 0.016),
                segs=8, rings=6,
                mat=mat_fur,
                color_fn=lambda _: espresso,
            )
            parts.append((fg, f"Hand{sname}"))

    # 7. DENIM SHORTS LEGS + FUR SHINS + SPORTY SNEAKERS!
    for side, sname in [(-1, "R"), (1, "L")]:
        short_leg = make_capsule_limb(
            f"Part_ShortLeg_{sname}",
            (side * 0.125, 0.0, 0.42),
            (side * 0.128, 0.0, 0.245),
            0.112, 0.098,
            segs=18, rings=12,
            mat=mat_cloth,
            color_fn=lambda co: denim_cuff if co.z < 0.27 else denim_blue,
        )
        parts.append((short_leg, f"Thigh{sname}"))

        shin = make_capsule_limb(
            f"Part_Leg_{sname}",
            (side * 0.128, 0.0, 0.27),
            (side * 0.130, 0.0, 0.085),
            0.076, 0.064,
            segs=18, rings=14,
            mat=mat_fur,
            color_fn=lambda co: ginger.lerp(espresso, smoothstep(0.18, 0.10, co.z)),
        )
        parts.append((shin, f"Leg{sname}_Grad"))

        # Sporty Sneaker Upper + Thick White Sole + White Toe Cap + Laces!
        sneaker_upper = make_part(
            f"Part_Sneaker_{sname}",
            (side * 0.132, -0.052, 0.074),
            (0.080, 0.128, 0.052),
            segs=20, rings=14,
            mat=mat_shoe,
            color_fn=lambda co: shoe_white if (co.y < -0.125 or co.z < 0.048) else shoe_red,
        )
        parts.append((sneaker_upper, f"Foot{sname}"))

        sole = make_part(
            f"Part_Sole_{sname}",
            (side * 0.132, -0.054, 0.028),
            (0.084, 0.134, 0.024),
            segs=18, rings=10,
            mat=mat_shoe,
            color_fn=lambda _: shoe_white,
        )
        parts.append((sole, f"Foot{sname}"))

        for li, ly in enumerate([-0.045, -0.075, -0.105]):
            lace = make_part(
                f"Part_Lace_{sname}_{li}",
                (side * 0.132, ly, 0.116 - li * 0.008),
                (0.036, 0.007, 0.007),
                segs=8, rings=6,
                mat=mat_shoe,
                color_fn=lambda _: shoe_white,
            )
            parts.append((lace, f"Foot{sname}"))

    # 8. CONTINUOUS SMOOTH FLUFFY TAIL!
    tail_obj = make_spline_tail("Part_Tail", mat_fur, ginger, cream, espresso)
    parts.append((tail_obj, "Tail_Grad"))

    # Join all parts into Sam_Mesh
    for obj, hint in parts:
        vg = obj.vertex_groups.new(name=f"HINT_{hint}")
        vg.add([v.index for v in obj.data.vertices], 1.0, "REPLACE")

    bpy.ops.object.select_all(action="DESELECT")
    for obj, _ in parts:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = parts[0][0]
    bpy.ops.object.join()
    sam_mesh = bpy.context.active_object
    sam_mesh.name = "Sam_Mesh"

    if sam_mesh.data.color_attributes:
        sam_mesh.data.color_attributes.active_color = sam_mesh.data.color_attributes[0]

    # Build 30-bone Armature
    arm_data = bpy.data.armatures.new("Sam_Armature_Data")
    arm_obj = bpy.data.objects.new("Sam_Armature", arm_data)
    bpy.context.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")
    eb = arm_data.edit_bones

    def add_bone(name, head, tail, parent=None):
        b = eb.new(name)
        b.head = Vector(head)
        b.tail = Vector(tail)
        if parent:
            b.parent = eb[parent]
        return b

    add_bone("Root", (0, 0, 0), (0, 0, 0.24))
    add_bone("Pelvis", (0, 0, 0.44), (0, 0, 0.60), "Root")
    add_bone("Spine", (0, 0, 0.60), (0, 0, 0.78), "Pelvis")
    add_bone("Chest", (0, 0, 0.78), (0, 0, 0.90), "Spine")
    add_bone("Neck", (0, 0, 0.90), (0, 0, 0.98), "Chest")
    add_bone("Head", (0, 0, 0.98), (0, 0, 1.30), "Neck")
    add_bone("Jaw", (0, -0.10, 0.98), (0, -0.25, 0.94), "Head")

    add_bone("EyeR", (-0.102, -0.202, 1.104), (-0.102, -0.28, 1.104), "Head")
    add_bone("EyeL", (0.102, -0.202, 1.104), (0.102, -0.28, 1.104), "Head")
    add_bone("EarR_Base", (-0.15, 0.0, 1.24), (-0.20, 0.0, 1.36), "Head")
    add_bone("EarR_Tip", (-0.20, 0.0, 1.36), (-0.25, 0.0, 1.48), "EarR_Base")
    add_bone("EarL_Base", (0.15, 0.0, 1.24), (0.20, 0.0, 1.36), "Head")
    add_bone("EarL_Tip", (0.20, 0.0, 1.36), (0.25, 0.0, 1.48), "EarL_Base")

    add_bone("Tail_1", (0.04, 0.18, 0.42), (0.16, 0.34, 0.50), "Pelvis")
    add_bone("Tail_2", (0.16, 0.34, 0.50), (0.28, 0.45, 0.66), "Tail_1")
    add_bone("Tail_3", (0.28, 0.45, 0.66), (0.35, 0.47, 0.88), "Tail_2")

    for side, sname in [(-1, "R"), (1, "L")]:
        add_bone(f"Shoulder{sname}", (side * 0.14, 0, 0.79), (side * 0.19, 0, 0.77), "Chest")
        add_bone(f"UpperArm{sname}", (side * 0.19, 0, 0.77), (side * 0.25, -0.02, 0.60), f"Shoulder{sname}")
        add_bone(f"Forearm{sname}", (side * 0.25, -0.02, 0.60), (side * 0.318, -0.058, 0.435), f"UpperArm{sname}")
        add_bone(f"Hand{sname}", (side * 0.318, -0.058, 0.435), (side * 0.324, -0.09, 0.36), f"Forearm{sname}")

    for side, sname in [(-1, "R"), (1, "L")]:
        add_bone(f"Thigh{sname}", (side * 0.125, 0, 0.42), (side * 0.128, 0, 0.23), "Pelvis")
        add_bone(f"Shin{sname}", (side * 0.128, 0, 0.23), (side * 0.130, 0, 0.08), f"Thigh{sname}")
        add_bone(f"Foot{sname}", (side * 0.130, 0, 0.08), (side * 0.132, -0.14, 0.02), f"Shin{sname}")

    bpy.ops.object.mode_set(mode="OBJECT")

    bone_names = [b.name for b in arm_data.bones]
    vgs = {bn: sam_mesh.vertex_groups.new(name=bn) for bn in bone_names}
    hint_map = {vg.index: vg.name[5:] for vg in sam_mesh.vertex_groups if vg.name.startswith("HINT_")}

    for v in sam_mesh.data.vertices:
        hint = None
        for g in v.groups:
            if g.group in hint_map:
                hint = hint_map[g.group]
                break
        co = v.co
        if hint == "Pelvis_Chest":
            t = max(0.0, min(1.0, (co.z - 0.44) / 0.40))
            if t < 0.5:
                k = t * 2.0
                vgs["Pelvis"].add([v.index], 1.0 - k, "REPLACE")
                vgs["Spine"].add([v.index], k, "REPLACE")
            else:
                k = (t - 0.5) * 2.0
                vgs["Spine"].add([v.index], 1.0 - k, "REPLACE")
                vgs["Chest"].add([v.index], k, "REPLACE")
        elif hint in ("ArmL_Grad", "ArmR_Grad"):
            s = hint[3]
            if co.z > 0.62:
                k = max(0.0, min(1.0, (0.72 - co.z) / 0.10))
                vgs[f"UpperArm{s}"].add([v.index], 1.0 - k, "REPLACE")
                vgs[f"Forearm{s}"].add([v.index], k, "REPLACE")
            else:
                k = max(0.0, min(1.0, (0.50 - co.z) / 0.08))
                vgs[f"Forearm{s}"].add([v.index], 1.0 - k, "REPLACE")
                vgs[f"Hand{s}"].add([v.index], k, "REPLACE")
        elif hint in ("LegL_Grad", "LegR_Grad"):
            s = hint[3]
            if co.z > 0.22:
                k = max(0.0, min(1.0, (0.28 - co.z) / 0.08))
                vgs[f"Thigh{s}"].add([v.index], 1.0 - k, "REPLACE")
                vgs[f"Shin{s}"].add([v.index], k, "REPLACE")
            else:
                k = max(0.0, min(1.0, (0.14 - co.z) / 0.07))
                vgs[f"Shin{s}"].add([v.index], 1.0 - k, "REPLACE")
                vgs[f"Foot{s}"].add([v.index], k, "REPLACE")
        elif hint in ("EarL_Grad", "EarR_Grad"):
            base = hint[:4] + "_Base"
            tip = hint[:4] + "_Tip"
            k = max(0.0, min(1.0, (co.z - 1.27) / 0.18))
            vgs[base].add([v.index], 1.0 - k, "REPLACE")
            vgs[tip].add([v.index], k, "REPLACE")
        elif hint == "Tail_Grad":
            if co.z < 0.56:
                k = smoothstep(0.42, 0.56, co.z)
                vgs["Tail_1"].add([v.index], 1.0 - k, "REPLACE")
                vgs["Tail_2"].add([v.index], k, "REPLACE")
            else:
                k = smoothstep(0.56, 0.78, co.z)
                vgs["Tail_2"].add([v.index], 1.0 - k, "REPLACE")
                vgs["Tail_3"].add([v.index], k, "REPLACE")
        elif hint in vgs:
            vgs[hint].add([v.index], 1.0, "REPLACE")
        else:
            vgs["Head"].add([v.index], 1.0, "REPLACE")

    for idx in sorted(hint_map.keys(), reverse=True):
        sam_mesh.vertex_groups.remove(sam_mesh.vertex_groups[idx])

    sam_mesh.parent = arm_obj
    mod = sam_mesh.modifiers.new("Armature", "ARMATURE")
    mod.object = arm_obj

    # 16 Expressive Shape Keys (initialized cleanly to 0.0!)
    basis = sam_mesh.shape_key_add(name="Basis", from_mix=False)

    def add_sk(name, fn):
        sk = sam_mesh.shape_key_add(name=name, from_mix=False)
        sk.value = 0.0
        for i in range(len(sam_mesh.data.vertices)):
            p = Vector(basis.data[i].co)
            sk.data[i].co = fn(p, i)
        return sk

    def make_blink(side_sign):
        def fn(p, _):
            if side_sign * p.x > 0.015 and p.y < -0.14 and abs(p.z - 1.104) < 0.09 and abs(abs(p.x) - 0.102) < 0.088:
                p.z = 1.104 + (p.z - 1.104) * 0.12
            return p
        return fn

    add_sk("blink_L", make_blink(1))
    add_sk("blink_R", make_blink(-1))
    add_sk("eyes_wide", lambda p, _: Vector((p.x, p.y, 1.104 + (p.z - 1.104) * 1.24)) if (p.y < -0.15 and abs(p.z - 1.104) < 0.095 and abs(abs(p.x) - 0.102) < 0.09) else p)

    def fn_happy(p, _):
        if p.y < -0.13 and 0.94 < p.z < 1.19:
            if p.z < 1.06 and abs(p.x) > 0.06:
                p.z += 0.022
            if abs(p.z - 1.104) < 0.08 and abs(abs(p.x) - 0.102) < 0.085:
                p.z = 1.110 + (p.z - 1.110) * 0.34
        return p
    add_sk("eyes_happy", fn_happy)

    def fn_brows_angry(p, _):
        if p.y < -0.17 and 1.14 < p.z < 1.25 and abs(p.x) < 0.18:
            inner = max(0.0, 1.0 - abs(p.x) / 0.15)
            p.z -= 0.036 * inner
            p.z += 0.012 * (1.0 - inner)
        return p
    add_sk("brows_angry", fn_brows_angry)

    def fn_brows_sad(p, _):
        if p.y < -0.17 and 1.14 < p.z < 1.25 and abs(p.x) < 0.18:
            inner = max(0.0, 1.0 - abs(p.x) / 0.14)
            p.z += 0.030 * inner
            p.z -= 0.016 * (1.0 - inner)
        return p
    add_sk("brows_sad", fn_brows_sad)

    def fn_smile(p, _):
        if p.y < -0.14 and 0.93 < p.z < 1.04 and abs(p.x) < 0.17:
            c = min(1.0, abs(p.x) / 0.10)
            p.z += 0.024 * c
            p.x *= 1.07
        return p
    add_sk("mouth_smile", fn_smile)

    def fn_mouth_o(p, _):
        if p.y < -0.16 and 0.91 < p.z < 1.02 and abs(p.x) < 0.11:
            p.x *= 0.72
            if p.z < 0.97:
                p.z -= 0.028
        return p
    add_sk("mouth_o", fn_mouth_o)

    def fn_frown(p, _):
        if p.y < -0.15 and 0.93 < p.z < 1.03 and abs(p.x) < 0.15:
            c = min(1.0, abs(p.x) / 0.10)
            p.z -= 0.022 * c
        return p
    add_sk("mouth_frown", fn_frown)

    add_sk("nose_scrunch", lambda p, _: Vector((p.x, p.y + 0.012, p.z + 0.025)) if (p.y < -0.20 and 1.00 < p.z < 1.10 and abs(p.x) < 0.085) else p)

    def fn_pull(center, delta):
        def f(p, _):
            d = (p - center).length
            if d < 0.16:
                w = 1.0 - d / 0.16
                return p + delta * w
            return p
        return f

    add_sk("cheek_pull_L", fn_pull(Vector((0.17, -0.14, 1.00)), Vector((0.12, -0.05, 0))))
    add_sk("cheek_pull_R", fn_pull(Vector((-0.17, -0.14, 1.00)), Vector((-0.12, -0.05, 0))))
    add_sk("nose_pull", fn_pull(Vector((0.0, -0.31, 1.03)), Vector((0, -0.13, 0))))
    add_sk("lip_pull", fn_pull(Vector((0.0, -0.26, 0.95)), Vector((0, -0.05, -0.08))))

    def fn_squash(p, _):
        p.z *= 0.40
        s = 1.48 - 0.18 * min(1.0, p.z / 0.7)
        p.x *= s
        p.y *= s
        return p
    add_sk("belly_squash", fn_squash)

    def fn_spike(p, idx):
        ctr = Vector((0, 0, 0.95 if p.z > 0.90 else 0.58))
        d = p - ctr
        if d.length > 0.15 and not (p.y < -0.18 and 1.00 < p.z < 1.16):
            sp = ((idx * 37) % 11) / 10.0
            if sp > 0.45:
                return p + d.normalized() * (0.045 * sp)
        return p
    add_sk("fur_spike", fn_spike)

    bpy.ops.object.select_all(action="DESELECT")
    arm_obj.select_set(True)
    sam_mesh.select_set(True)
    bpy.context.view_layer.objects.active = arm_obj

    bpy.ops.export_scene.gltf(
        filepath="public/models/sam.glb",
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=False,
        export_skins=True,
        export_morph=True,
        export_morph_normal=False,
        export_materials="EXPORT",
        export_image_format="JPEG",
        export_jpeg_quality=85,
    )
    print("Exported clothed realistic public/models/sam.glb! Verts:", len(sam_mesh.data.vertices))

    # Render Cycles preview
    cam_data = bpy.data.cameras.new("PreviewCam")
    cam = bpy.data.objects.new("PreviewCam", cam_data)
    cam.location = (0.28, -2.55, 0.94)
    direction = Vector((0, 0, 0.76)) - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(cam)
    bpy.context.scene.camera = cam

    world = bpy.data.worlds.new("W")
    bpy.context.scene.world = world
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.14, 0.16, 0.22, 1.0)

    for lpos, energy in [((-1.8, -2.2, 2.5), 175), ((1.6, -1.8, 1.5), 95), ((0.5, 2.0, 2.2), 110)]:
        ld = bpy.data.lights.new("L", type="POINT")
        ld.energy = energy
        lo = bpy.data.objects.new("L", ld)
        lo.location = lpos
        bpy.context.collection.objects.link(lo)

    bpy.context.scene.render.engine = "CYCLES"
    bpy.context.scene.cycles.device = "CPU"
    bpy.context.scene.cycles.samples = 24
    bpy.context.scene.render.resolution_x = 480
    bpy.context.scene.render.resolution_y = 540
    bpy.context.scene.render.filepath = "/tmp/sam_preview.png"
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    build_sam()
