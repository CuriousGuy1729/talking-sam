import bpy
import bmesh
import math
import os
from PIL import Image
from mathutils import Vector, Euler

os.makedirs("public/models", exist_ok=True)
os.makedirs("/tmp/opt_tex", exist_ok=True)


def opt_tex(src_path, max_dim=512):
    name = os.path.splitext(os.path.basename(src_path))[0] + ".jpg"
    dst = f"/tmp/opt_tex/{name}"
    img = Image.open(src_path).convert("RGB")
    img.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
    img.save(dst, "JPEG", quality=82)
    return dst


def load_image_cached(path):
    abs_path = os.path.abspath(path)
    for img in bpy.data.images:
        if img.filepath == abs_path:
            return img
    return bpy.data.images.load(abs_path)


def make_tex_mat(name, tex_path, roughness=0.65, metallic=0.0, scale=(1, 1, 1), emissive=0.0, tint=(1, 1, 1, 1)):
    mat = bpy.data.materials.new(name=name)
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic

    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = load_image_cached(opt_tex(tex_path))
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = scale
    nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], tex.inputs["Vector"])

    if tint != (1, 1, 1, 1):
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.blend_type = "MULTIPLY"
        mix.inputs["Factor"].default_value = 0.7
        mix.inputs["B"].default_value = tint
        nt.links.new(tex.outputs["Color"], mix.inputs["A"])
        nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
    else:
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])

    if emissive > 0:
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = emissive

    return mat


def make_mat(name, color, roughness=0.5, metallic=0.0, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission is not None:
        bsdf.inputs["Emission Color"].default_value = emission
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def add_box(name, loc, size, mat, rot=(0, 0, 0), bevel=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    uv_layer = bm.loops.layers.uv.verify()
    for v in bm.verts:
        v.co.x *= size[0]
        v.co.y *= size[1]
        v.co.z *= size[2]
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect="EDGES")
    for f in bm.faces:
        f.smooth = bevel > 0
        n = f.normal
        for l in f.loops:
            c = l.vert.co
            if abs(n.z) > 0.7:
                l[uv_layer].uv = (c.x / max(0.01, size[0]) + 0.5, c.y / max(0.01, size[1]) + 0.5)
            elif abs(n.y) > 0.7:
                l[uv_layer].uv = (c.x / max(0.01, size[0]) + 0.5, c.z / max(0.01, size[2]) + 0.5)
            else:
                l[uv_layer].uv = (c.y / max(0.01, size[1]) + 0.5, c.z / max(0.01, size[2]) + 0.5)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc
    obj.rotation_euler = rot
    obj.data.materials.append(mat)
    bpy.context.collection.objects.link(obj)
    return obj


def add_cyl(name, loc, r1, r2, depth, mat, segs=24, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r1, radius2=r2, depth=depth)
    for f in bm.faces:
        f.smooth = True
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc
    obj.rotation_euler = rot
    obj.data.materials.append(mat)
    bpy.context.collection.objects.link(obj)
    return obj


def build_room():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    # Materials
    m_floor = make_tex_mat("Room_Floor", "public/textures/wood_floor.png", roughness=0.38, scale=(3.2, 3.2, 1.0))
    m_wall = make_tex_mat("Room_Wall", "public/textures/wall_plaster.png", roughness=0.88, scale=(3.0, 2.0, 1.0), tint=(0.94, 0.92, 0.89, 1.0))
    m_wall_accent = make_mat("Room_AccentWall", (0.20, 0.27, 0.30, 1.0), roughness=0.82)
    m_rug = make_tex_mat("Room_Rug", "public/textures/cozy_rug.png", roughness=0.92, scale=(1.0, 1.0, 1.0))
    m_poster = make_tex_mat("Room_Poster", "public/textures/wall_poster.png", roughness=0.35, scale=(1.0, 1.0, 1.0))
    m_sky = make_tex_mat("Room_Skyline", "public/textures/window_skyline.png", roughness=0.9, scale=(1.0, 1.0, 1.0), emissive=1.15)

    m_oak = make_mat("Wood_Oak", (0.56, 0.39, 0.24, 1.0), roughness=0.45)
    m_walnut = make_mat("Wood_Walnut", (0.28, 0.18, 0.12, 1.0), roughness=0.42)
    m_trim = make_mat("Wall_Trim", (0.94, 0.92, 0.88, 1.0), roughness=0.55)
    m_sofa = make_mat("Sofa_Fabric", (0.85, 0.44, 0.30, 1.0), roughness=0.88)
    m_pillow_1 = make_mat("Pillow_Teal", (0.24, 0.56, 0.58, 1.0), roughness=0.85)
    m_pillow_2 = make_mat("Pillow_Gold", (0.92, 0.72, 0.28, 1.0), roughness=0.85)
    m_brass = make_mat("Metal_Brass", (0.86, 0.68, 0.32, 1.0), roughness=0.25, metallic=0.88)
    m_dark_metal = make_mat("Metal_Dark", (0.12, 0.13, 0.15, 1.0), roughness=0.32, metallic=0.82)
    m_lampshade = make_mat("Lamp_Shade", (0.98, 0.91, 0.78, 1.0), roughness=0.65, emission=(1.0, 0.84, 0.56, 1.0), emission_strength=1.2)
    m_pot = make_mat("Pot_Ceramic", (0.88, 0.85, 0.80, 1.0), roughness=0.35)
    m_soil = make_mat("Plant_Soil", (0.18, 0.13, 0.10, 1.0), roughness=0.95)
    m_leaf = make_mat("Plant_Leaf", (0.18, 0.48, 0.24, 1.0), roughness=0.42)
    m_boombox = make_mat("Boombox_Body", (0.16, 0.18, 0.22, 1.0), roughness=0.35, metallic=0.35)
    m_speaker_ring = make_mat("Speaker_Ring", (0.25, 0.84, 0.78, 1.0), roughness=0.25, emission=(0.2, 0.85, 0.8, 1.0), emission_strength=0.9)

    # Note: In Blender, Z is UP, Sam faces -Y (so back wall is at +Y!).
    # Room dimensions: X in [-3.4, 3.4], Y in [-3.0, 2.4], Z in [0, 3.4]

    # Floor
    add_box("Floor", (0, -0.2, -0.05), (7.2, 6.2, 0.1), m_floor)

    # Cozy Woven Area Rug under Sam (slightly raised Z=0.006)
    add_box("Cozy_Rug", (0, -0.15, 0.008), (2.5, 1.85, 0.016), m_rug, bevel=0.006)

    # Back Wall (Y = 2.15) with opening for Window on Left (X from -2.35 to -0.55, Z from 0.75 to 2.55)
    # Build back wall out of clean panels around the window cutout!
    # Lower panel under window
    add_box("Wall_Back_Lower", (-1.45, 2.18, 0.375), (2.2, 0.14, 0.75), m_wall)
    # Upper panel above window
    add_box("Wall_Back_Upper", (-1.45, 2.18, 2.975), (2.2, 0.14, 0.85), m_wall)
    # Far left back panel
    add_box("Wall_Back_Left", (-2.95, 2.18, 1.70), (0.95, 0.14, 3.40), m_wall)
    # Center & Right back panel (accent sage-slate behind Sam/poster!)
    add_box("Wall_Back_Right", (1.45, 2.18, 1.70), (3.95, 0.14, 3.40), m_wall_accent)

    # Side walls (left X=-3.35, right X=3.35)
    add_box("Wall_Left", (-3.35, -0.2, 1.70), (0.14, 5.4, 3.40), m_wall)
    add_box("Wall_Right", (3.35, -0.2, 1.70), (0.14, 5.4, 3.40), m_wall)

    # Baseboards
    add_box("Baseboard_Back", (0, 2.09, 0.06), (6.8, 0.04, 0.12), m_trim)
    add_box("Baseboard_Left", (-3.26, -0.2, 0.06), (0.04, 5.2, 0.12), m_trim)
    add_box("Baseboard_Right", (3.26, -0.2, 0.06), (0.04, 5.2, 0.12), m_trim)

    # Window Frame + Mullions + Sill at X=-1.45, Y=2.14, Z=1.65 (opening 1.8m x 1.8m)
    add_box("Win_Sill", (-1.45, 2.06, 0.74), (1.96, 0.24, 0.05), m_trim, bevel=0.01)
    add_box("Win_Top", (-1.45, 2.13, 2.55), (1.90, 0.12, 0.07), m_trim)
    add_box("Win_Left", (-2.36, 2.13, 1.65), (0.08, 0.12, 1.84), m_trim)
    add_box("Win_Right", (-0.54, 2.13, 1.65), (0.08, 0.12, 1.84), m_trim)
    add_box("Win_Mullion_V", (-1.45, 2.14, 1.65), (0.04, 0.05, 1.78), m_trim)
    add_box("Win_Mullion_H", (-1.45, 2.14, 1.65), (1.78, 0.05, 0.04), m_trim)

    # Exterior Skyline Vista Plane behind Window (Y = 2.65)
    sky = add_box("Window_Skyline", (-1.45, 2.68, 1.65), (3.4, 0.04, 2.3), m_sky)

    # Framed Wall Art Poster (Interactive_Poster) on right-center back wall (X=0.85, Y=2.09, Z=1.78)
    poster_grp = bpy.data.objects.new("Interactive_Poster", None)
    poster_grp.location = (0.85, 2.09, 1.78)
    bpy.context.collection.objects.link(poster_grp)

    p_art = add_box("Poster_Art", (0, -0.01, 0), (0.72, 0.02, 1.02), m_poster)
    p_art.parent = poster_grp
    p_frame = add_box("Poster_Frame", (0, 0.005, 0), (0.78, 0.035, 1.08), m_oak, bevel=0.008)
    p_frame.parent = poster_grp

    # Wall Shelf on right (X=2.25, Y=1.95, Z=1.55) with mini decorative items
    add_box("Wall_Shelf", (2.25, 1.95, 1.55), (1.15, 0.26, 0.045), m_oak, bevel=0.006)
    book_cols = [(0.86, 0.30, 0.26, 1), (0.24, 0.52, 0.76, 1), (0.92, 0.72, 0.24, 1), (0.32, 0.68, 0.44, 1)]
    for bi, bc in enumerate(book_cols):
        bm_mat = make_mat(f"Book_{bi}", bc, roughness=0.6)
        add_box(f"Shelf_Book_{bi}", (1.85 + bi * 0.065, 1.94, 1.68), (0.052, 0.18, 0.22), bm_mat, bevel=0.004)
    # Mini golden trophy on shelf
    add_cyl("Trophy_Base", (2.52, 1.94, 1.60), 0.05, 0.045, 0.06, m_walnut)
    add_cyl("Trophy_Cup", (2.52, 1.94, 1.68), 0.032, 0.065, 0.10, m_brass)

    # Tall Modern Floor Lamp on Left (Interactive_Lamp at X=-2.25, Y=1.15, Z=0)
    lamp_grp = bpy.data.objects.new("Interactive_Lamp", None)
    lamp_grp.location = (-2.25, 1.15, 0)
    bpy.context.collection.objects.link(lamp_grp)
    for o in [
        add_cyl("Lamp_Base", (0, 0, 0.02), 0.22, 0.20, 0.04, m_dark_metal),
        add_cyl("Lamp_Pole", (0, 0, 0.92), 0.022, 0.022, 1.80, m_brass),
        add_cyl("Lamp_Shade", (0, 0, 1.82), 0.24, 0.15, 0.32, m_lampshade),
    ]:
        o.parent = lamp_grp

    # Potted Monstera Plant on Left Foreground-Side (Interactive_Plant at X=-2.45, Y=-0.15, Z=0)
    plant_grp = bpy.data.objects.new("Interactive_Plant", None)
    plant_grp.location = (-2.45, -0.15, 0)
    bpy.context.collection.objects.link(plant_grp)
    add_cyl("Plant_Pot", (0, 0, 0.19), 0.16, 0.22, 0.38, m_pot).parent = plant_grp
    add_cyl("Plant_Soil", (0, 0, 0.36), 0.19, 0.19, 0.03, m_soil).parent = plant_grp
    for li in range(7):
        ang = li * (2 * math.pi / 7)
        stem = add_cyl(f"Plant_Stem_{li}", (math.cos(ang) * 0.08, math.sin(ang) * 0.08, 0.56), 0.012, 0.008, 0.42, m_leaf, rot=(math.sin(ang) * 0.45, -math.cos(ang) * 0.45, 0))
        stem.parent = plant_grp
        leaf = add_box(f"Plant_Leaf_{li}", (math.cos(ang) * 0.20, math.sin(ang) * 0.20, 0.74 + (li % 2) * 0.08), (0.16, 0.24, 0.014), m_leaf, rot=(0.45, 0.15, ang + 1.57), bevel=0.006)
        leaf.parent = plant_grp

    # Cozy Lounge Sofa on Back-Right (X=2.05, Y=1.28, Z=0, rotated slightly toward center)
    sofa_grp = bpy.data.objects.new("Room_Sofa", None)
    sofa_grp.location = (2.15, 1.25, 0)
    sofa_grp.rotation_euler = (0, 0, -0.45)
    bpy.context.collection.objects.link(sofa_grp)
    for o in [
        add_box("Sofa_Base", (0, 0, 0.22), (1.55, 0.78, 0.26), m_sofa, bevel=0.05),
        add_box("Sofa_Back", (0, 0.30, 0.52), (1.55, 0.22, 0.56), m_sofa, bevel=0.05),
        add_box("Sofa_ArmL", (-0.70, 0.02, 0.38), (0.20, 0.76, 0.36), m_sofa, bevel=0.04),
        add_box("Sofa_ArmR", (0.70, 0.02, 0.38), (0.20, 0.76, 0.36), m_sofa, bevel=0.04),
        add_box("Sofa_Pillow1", (-0.42, 0.14, 0.46), (0.28, 0.12, 0.28), m_pillow_1, rot=(-0.2, 0.1, 0.2), bevel=0.04),
        add_box("Sofa_Pillow2", (0.38, 0.14, 0.46), (0.28, 0.12, 0.28), m_pillow_2, rot=(-0.2, -0.1, -0.25), bevel=0.04),
    ]:
        o.parent = sofa_grp
    for lx in [-0.62, 0.62]:
        for ly in [-0.28, 0.28]:
            add_cyl(f"Sofa_Leg_{lx}_{ly}", (lx, ly, 0.05), 0.025, 0.032, 0.10, m_walnut).parent = sofa_grp

    # Media Console / Side Table + Interactive Boombox on Right (X=2.45, Y=-0.25)
    add_box("Console_Top", (2.55, -0.25, 0.52), (0.65, 0.95, 0.05), m_walnut, bevel=0.008)
    for lx in [2.28, 2.82]:
        for ly in [-0.65, 0.15]:
            add_cyl(f"Console_Leg_{lx}_{ly}", (lx, ly, 0.25), 0.022, 0.028, 0.50, m_dark_metal)

    boom_grp = bpy.data.objects.new("Interactive_Boombox", None)
    boom_grp.location = (2.50, -0.25, 0.68)
    boom_grp.rotation_euler = (0, 0, -1.25)
    bpy.context.collection.objects.link(boom_grp)
    add_box("Boombox_Case", (0, 0, 0), (0.54, 0.20, 0.26), m_boombox, bevel=0.025).parent = boom_grp
    add_box("Boombox_Handle", (0, 0, 0.16), (0.32, 0.04, 0.03), m_dark_metal, bevel=0.008).parent = boom_grp
    for sx in [-0.15, 0.15]:
        add_cyl(f"Boombox_Cone_{sx}", (sx, -0.105, -0.01), 0.085, 0.085, 0.02, m_speaker_ring, rot=(1.5708, 0, 0)).parent = boom_grp
        add_cyl(f"Boombox_Center_{sx}", (sx, -0.112, -0.01), 0.035, 0.035, 0.02, m_dark_metal, rot=(1.5708, 0, 0)).parent = boom_grp

    bpy.ops.export_scene.gltf(
        filepath="public/models/room.glb",
        export_format="GLB",
        export_yup=True,
        export_materials="EXPORT",
        export_image_format="JPEG",
        export_jpeg_quality=88,
    )
    print("Exported public/models/room.glb!")


if __name__ == "__main__":
    build_room()
