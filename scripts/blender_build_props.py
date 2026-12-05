import bpy
import bmesh
import math
import os
from mathutils import Vector, Euler

os.makedirs("public/models", exist_ok=True)


def make_mat(name, color, roughness=0.4, metallic=0.0, emission=None, emission_strength=0.0, coat=0.0):
    mat = bpy.data.materials.new(name=name)
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    if emission is not None:
        bsdf.inputs["Emission Color"].default_value = emission
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def add_sphere(name, parent, loc, radii, mat, segs=18, rings=12, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=1.0)
    for v in bm.verts:
        v.co.x *= radii[0]
        v.co.y *= radii[1]
        v.co.z *= radii[2]
    for f in bm.faces:
        f.smooth = True
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.parent = parent
    obj.location = loc
    obj.rotation_euler = rot
    obj.data.materials.append(mat)
    bpy.context.collection.objects.link(obj)
    return obj


def add_cyl(name, parent, loc, r1, r2, depth, mat, segs=18, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r1, radius2=r2, depth=depth)
    for f in bm.faces:
        f.smooth = True
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.parent = parent
    obj.location = loc
    obj.rotation_euler = rot
    obj.data.materials.append(mat)
    bpy.context.collection.objects.link(obj)
    return obj


def add_box(name, parent, loc, size, mat, rot=(0, 0, 0), bevel=0.0):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= size[0]
        v.co.y *= size[1]
        v.co.z *= size[2]
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect="EDGES")
    for f in bm.faces:
        f.smooth = bevel > 0
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.parent = parent
    obj.location = loc
    obj.rotation_euler = rot
    obj.data.materials.append(mat)
    bpy.context.collection.objects.link(obj)
    return obj


def add_torus(name, parent, loc, major_r, minor_r, mat, segs=24, minor_segs=10, rot=(0, 0, 0)):
    bm = bmesh.new()
    for i in range(segs):
        a0 = 2 * math.pi * i / segs
        ca, sa = math.cos(a0), math.sin(a0)
        for j in range(minor_segs):
            b0 = 2 * math.pi * j / minor_segs
            cb, sb = math.cos(b0), math.sin(b0)
            r = major_r + minor_r * cb
            bm.verts.new((r * ca, r * sa, minor_r * sb))
    bm.verts.ensure_lookup_table()
    for i in range(segs):
        ni = (i + 1) % segs
        for j in range(minor_segs):
            nj = (j + 1) % minor_segs
            v1 = bm.verts[i * minor_segs + j]
            v2 = bm.verts[ni * minor_segs + j]
            v3 = bm.verts[ni * minor_segs + nj]
            v4 = bm.verts[i * minor_segs + nj]
            f = bm.faces.new((v1, v2, v3, v4))
            f.smooth = True
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.parent = parent
    obj.location = loc
    obj.rotation_euler = rot
    obj.data.materials.append(mat)
    bpy.context.collection.objects.link(obj)
    return obj


def group(name):
    g = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(g)
    return g


def build_props():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    m_black = make_mat("Prop_Black", (0.08, 0.08, 0.10, 1), roughness=0.25, metallic=0.3, coat=0.5)
    m_metal = make_mat("Prop_Metal", (0.75, 0.78, 0.82, 1), roughness=0.22, metallic=0.9)
    m_brass = make_mat("Prop_Brass", (0.92, 0.72, 0.24, 1), roughness=0.25, metallic=0.88)
    m_wood = make_mat("Prop_Wood", (0.55, 0.34, 0.18, 1), roughness=0.55)
    m_red = make_mat("Prop_Red", (0.90, 0.18, 0.18, 1), roughness=0.32, coat=0.3)
    m_yellow = make_mat("Prop_Yellow", (0.98, 0.82, 0.18, 1), roughness=0.35)
    m_blue = make_mat("Prop_Blue", (0.20, 0.56, 0.94, 1), roughness=0.32)
    m_cyan = make_mat("Prop_Cyan", (0.25, 0.88, 0.98, 1), roughness=0.20, emission=(0.25, 0.88, 1.0, 1), emission_strength=1.5)
    m_spark = make_mat("Prop_Spark", (1.0, 0.58, 0.12, 1), roughness=0.3, emission=(1.0, 0.6, 0.1, 1), emission_strength=2.4)
    m_green = make_mat("Prop_Green", (0.24, 0.78, 0.34, 1), roughness=0.38)
    m_pink = make_mat("Prop_Pink", (0.96, 0.48, 0.68, 1), roughness=0.35)
    m_cream = make_mat("Prop_Cream", (0.96, 0.88, 0.72, 1), roughness=0.45)
    m_indigo = make_mat("Prop_Indigo", (0.22, 0.18, 0.58, 1), roughness=0.5)
    m_purple = make_mat("Prop_Purple", (0.64, 0.24, 0.86, 1), roughness=0.32)

    # 1. Cartoon Bomb
    bomb = group("Prop_Bomb")
    add_sphere("Bomb_Sphere", bomb, (0, 0, 0.16), (0.16, 0.16, 0.16), m_black)
    add_cyl("Bomb_Collar", bomb, (0, 0, 0.32), 0.055, 0.045, 0.06, m_brass)
    add_cyl("Bomb_Fuse", bomb, (0.02, 0, 0.38), 0.014, 0.012, 0.10, m_cream, rot=(0, 0.35, 0))
    add_sphere("Bomb_Spark", bomb, (0.04, 0, 0.43), (0.026, 0.026, 0.026), m_spark)

    # 2. Slingshot (Y-fork tips aligned cleanly for dynamic 3D elastic bands!)
    sling = group("Prop_Slingshot")
    add_cyl("Sling_Handle", sling, (0, 0, 0.08), 0.024, 0.028, 0.18, m_wood)
    add_cyl("Sling_Grip", sling, (0, 0, 0.06), 0.027, 0.027, 0.10, m_red)
    add_cyl("Sling_ForkL", sling, (-0.065, 0, 0.24), 0.018, 0.015, 0.18, m_wood, rot=(0, -0.52, 0))
    add_cyl("Sling_ForkR", sling, (0.065, 0, 0.24), 0.018, 0.015, 0.18, m_wood, rot=(0, 0.52, 0))
    add_sphere("Sling_TipL", sling, (-0.11, 0, 0.315), (0.018, 0.018, 0.018), m_black)
    add_sphere("Sling_TipR", sling, (0.11, 0, 0.315), (0.018, 0.018, 0.018), m_black)

    # 3. Giant Foam Hammer
    hammer = group("Prop_Hammer")
    add_cyl("Hammer_Handle", hammer, (0, 0, 0.32), 0.032, 0.036, 0.72, m_wood)
    add_cyl("Hammer_Head", hammer, (0, 0, 0.72), 0.22, 0.22, 0.46, m_red, rot=(1.5708, 0, 0))
    add_cyl("Hammer_Ring1", hammer, (0, -0.22, 0.72), 0.235, 0.235, 0.05, m_yellow, rot=(1.5708, 0, 0))
    add_cyl("Hammer_Ring2", hammer, (0, 0.22, 0.72), 0.235, 0.235, 0.05, m_yellow, rot=(1.5708, 0, 0))

    # 4. Giant Standing Fan
    fan = group("Prop_Fan")
    add_cyl("Fan_Base", fan, (0, 0, 0.03), 0.24, 0.20, 0.06, m_metal)
    add_cyl("Fan_Pole", fan, (0, 0, 0.55), 0.028, 0.024, 1.0, m_metal)
    add_torus("Fan_Cage", fan, (0, -0.02, 1.08), 0.28, 0.02, m_blue, rot=(1.5708, 0, 0))
    blades = bpy.data.objects.new("Fan_Blades", None)
    blades.parent = fan
    blades.location = (0, -0.02, 1.08)
    bpy.context.collection.objects.link(blades)
    add_sphere("Fan_Hub", blades, (0, 0, 0), (0.05, 0.04, 0.05), m_metal)
    for bi in range(4):
        ang = bi * math.pi / 2
        add_box(f"Fan_Blade_{bi}", blades, (math.cos(ang) * 0.14, 0, math.sin(ang) * 0.14), (0.20, 0.012, 0.075), m_cyan, rot=(0.28, ang, 0), bevel=0.004)

    # 5. Paint Cannon
    cannon = group("Prop_PaintCannon")
    add_cyl("Cannon_Barrel", cannon, (0, 0, 0.16), 0.11, 0.085, 0.48, m_purple, rot=(1.5708, 0, 0))
    add_torus("Cannon_Muzzle", cannon, (0, -0.24, 0.16), 0.11, 0.025, m_yellow, rot=(1.5708, 0, 0))
    add_cyl("Cannon_Tank", cannon, (0, 0.08, 0.28), 0.07, 0.07, 0.18, m_pink)

    # 6. Spring Boxing Glove
    glove = group("Prop_SpringGlove")
    add_sphere("Glove_Main", glove, (0, -0.05, 0), (0.16, 0.19, 0.15), m_red)
    add_sphere("Glove_Thumb", glove, (0.14, -0.02, -0.02), (0.065, 0.09, 0.065), m_red)
    add_cyl("Glove_Cuff", glove, (0, 0.13, 0), 0.10, 0.11, 0.10, m_cream, rot=(1.5708, 0, 0))
    for si in range(6):
        add_torus(f"Glove_Spring_{si}", glove, (0, 0.20 + si * 0.065, 0), 0.075, 0.014, m_metal, rot=(1.5708, 0, 0))

    # 7. Freeze Ray
    freeze = group("Prop_FreezeRay")
    add_box("Freeze_Body", freeze, (0, 0, 0.12), (0.10, 0.36, 0.12), m_blue, bevel=0.015)
    add_cyl("Freeze_Barrel", freeze, (0, -0.24, 0.12), 0.04, 0.025, 0.18, m_cyan, rot=(1.5708, 0, 0))
    add_sphere("Freeze_Tank", freeze, (0, 0.04, 0.21), (0.055, 0.09, 0.055), m_cyan)
    add_box("Freeze_Grip", freeze, (0, 0.08, 0.02), (0.055, 0.07, 0.14), m_metal, rot=(0.25, 0, 0))

    # 8. Air Blower
    blower = group("Prop_AirBlower")
    add_sphere("Blower_Body", blower, (0, 0.08, 0.14), (0.12, 0.14, 0.12), m_yellow)
    add_cyl("Blower_Tube", blower, (0, -0.14, 0.14), 0.06, 0.042, 0.34, m_black, rot=(1.5708, 0, 0))

    # 9. Bubble Wand
    wand = group("Prop_BubbleWand")
    add_cyl("Wand_Stick", wand, (0, 0, 0.14), 0.014, 0.014, 0.28, m_pink)
    add_torus("Wand_Ring", wand, (0, 0, 0.34), 0.075, 0.015, m_yellow)

    # 10. Realistic Contoured Guitar (figure-8 body, rosette, sound hole, bridge, frets, 6 strings, 6 tuning pegs!)
    guitar = group("Prop_Guitar")
    m_rosewood = make_mat("Prop_Rosewood", (0.22, 0.11, 0.07, 1), roughness=0.42)
    m_sunburst = make_mat("Prop_Sunburst", (0.72, 0.22, 0.08, 1), roughness=0.18, coat=0.9)
    # Contoured figure-8 body (lower bout + waist + upper bout)
    add_cyl("Guitar_LowerBout", guitar, (0, 0, -0.07), 0.155, 0.155, 0.068, m_sunburst, segs=28, rot=(1.5708, 0, 0))
    add_cyl("Guitar_UpperBout", guitar, (0, 0, 0.095), 0.118, 0.118, 0.066, m_sunburst, segs=24, rot=(1.5708, 0, 0))
    add_box("Guitar_Waist", guitar, (0, 0, 0.01), (0.175, 0.065, 0.16), m_sunburst, bevel=0.015)
    # Rosette ring & dark sound hole
    add_torus("Guitar_Rosette", guitar, (0, -0.035, 0.03), 0.052, 0.006, m_brass, segs=24, minor_segs=8, rot=(1.5708, 0, 0))
    add_cyl("Guitar_SoundHole", guitar, (0, -0.033, 0.03), 0.044, 0.044, 0.012, m_black, segs=24, rot=(1.5708, 0, 0))
    # Teardrop-like pickguard + rosewood bridge + saddle
    add_sphere("Guitar_Pickguard", guitar, (0.055, -0.035, -0.02), (0.042, 0.004, 0.068), m_black, segs=16, rings=8)
    add_box("Guitar_Bridge", guitar, (0, -0.038, -0.11), (0.11, 0.012, 0.028), m_rosewood, bevel=0.003)
    add_box("Guitar_Saddle", guitar, (0, -0.043, -0.105), (0.075, 0.006, 0.006), m_cream)
    # Neck + rosewood fretboard + metallic frets
    add_box("Guitar_NeckBack", guitar, (0, -0.008, 0.36), (0.044, 0.022, 0.42), m_wood, bevel=0.006)
    add_box("Guitar_Fretboard", guitar, (0, -0.022, 0.35), (0.046, 0.008, 0.45), m_rosewood, bevel=0.002)
    for fi in range(10):
        fz = 0.15 + fi * 0.040
        add_box(f"Guitar_Fret_{fi}", guitar, (0, -0.027, fz), (0.044, 0.003, 0.003), m_metal)
    # 6 gleaming steel strings from bridge to nut!
    for si in range(6):
        sx = -0.018 + si * 0.0072
        add_cyl(f"Guitar_String_{si}", guitar, (sx, -0.031, 0.23), 0.0014, 0.0014, 0.66, m_metal, segs=6)
    # Contoured headstock + 6 chrome tuning pegs
    add_box("Guitar_Headstock", guitar, (0, -0.012, 0.635), (0.068, 0.018, 0.125), m_rosewood, rot=(0.12, 0, 0), bevel=0.006)
    for pi in range(3):
        pz = 0.595 + pi * 0.035
        add_cyl(f"Guitar_PegL_{pi}", guitar, (-0.045, -0.012, pz), 0.006, 0.006, 0.024, m_metal, rot=(0, 1.5708, 0))
        add_cyl(f"Guitar_PegR_{pi}", guitar, (0.045, -0.012, pz), 0.006, 0.006, 0.024, m_metal, rot=(0, 1.5708, 0))

    # 11. Drum + Drumsticks
    drum = group("Prop_Drum")
    add_cyl("Drum_Shell", drum, (0, 0, 0.12), 0.20, 0.20, 0.22, m_blue)
    add_cyl("Drum_Head", drum, (0, 0, 0.235), 0.205, 0.205, 0.02, m_cream)
    add_torus("Drum_Rim", drum, (0, 0, 0.238), 0.205, 0.014, m_brass)

    # 12. Microphone on Stand
    mic = group("Prop_Microphone")
    add_cyl("Mic_Base", mic, (0, 0, 0.02), 0.14, 0.12, 0.04, m_black)
    add_cyl("Mic_Stand", mic, (0, 0, 0.52), 0.015, 0.015, 1.0, m_metal)
    add_cyl("Mic_Handle", mic, (0, -0.04, 1.04), 0.022, 0.018, 0.14, m_black, rot=(0.45, 0, 0))
    add_sphere("Mic_Head", mic, (0, -0.08, 1.11), (0.045, 0.045, 0.052), m_metal)

    # 13-17. Foods
    pizza = group("Prop_Food_Pizza")
    add_box("Pizza_Crust", pizza, (0, 0.08, 0), (0.16, 0.035, 0.032), m_wood, bevel=0.01)
    add_box("Pizza_Slice", pizza, (0, -0.01, 0), (0.14, 0.16, 0.018), m_yellow, bevel=0.006)
    add_cyl("Pizza_Pep1", pizza, (-0.025, 0.01, 0.012), 0.022, 0.022, 0.006, m_red)
    add_cyl("Pizza_Pep2", pizza, (0.028, -0.03, 0.012), 0.02, 0.02, 0.006, m_red)

    donut = group("Prop_Food_Donut")
    add_torus("Donut_Dough", donut, (0, 0, 0), 0.075, 0.036, m_wood)
    add_torus("Donut_Icing", donut, (0, 0, 0.012), 0.075, 0.034, m_pink)

    chili = group("Prop_Food_Chili")
    add_cyl("Chili_Body", chili, (0, 0, 0), 0.032, 0.008, 0.16, m_red, rot=(0.35, 0, 0))
    add_cyl("Chili_Stem", chili, (0, -0.02, 0.085), 0.008, 0.012, 0.04, m_green)

    icecream = group("Prop_Food_IceCream")
    add_cyl("Cone", icecream, (0, 0, -0.05), 0.006, 0.052, 0.14, m_wood)
    add_sphere("Scoop1", icecream, (0, 0, 0.04), (0.055, 0.055, 0.055), m_pink)
    add_sphere("Scoop2", icecream, (0, 0, 0.10), (0.045, 0.045, 0.045), m_cyan)

    apple = group("Prop_Food_Apple")
    add_sphere("Apple_Body", apple, (0, 0, 0), (0.068, 0.068, 0.062), m_red)
    add_cyl("Apple_Stem", apple, (0, 0, 0.068), 0.006, 0.008, 0.035, m_wood)
    add_box("Apple_Leaf", apple, (0.025, 0, 0.075), (0.04, 0.02, 0.005), m_green, rot=(0, 0.3, 0.4))

    # 18-24. Costume Wearables (aligned to attachment bone local space!)
    crown = group("Hat_Crown")
    add_cyl("Crown_Band", crown, (0, 0, 0.03), 0.135, 0.15, 0.08, m_brass, segs=12)
    for ci in range(6):
        ang = ci * math.pi / 3
        add_cyl(f"Crown_Tip_{ci}", crown, (math.cos(ang) * 0.135, math.sin(ang) * 0.135, 0.095), 0.026, 0.004, 0.065, m_brass)
        add_sphere(f"Crown_Gem_{ci}", crown, (math.cos(ang) * 0.145, math.sin(ang) * 0.145, 0.045), (0.016, 0.016, 0.016), m_red if ci % 2 == 0 else m_cyan)

    wizard = group("Hat_Wizard")
    add_cyl("Wiz_Brim", wizard, (0, 0, 0), 0.28, 0.28, 0.018, m_indigo, segs=24)
    add_cyl("Wiz_Cone", wizard, (0, 0.02, 0.22), 0.15, 0.01, 0.44, m_indigo, segs=24, rot=(0.15, 0, 0))
    add_torus("Wiz_Band", wizard, (0, 0, 0.025), 0.15, 0.016, m_brass)

    prop_hat = group("Hat_Propeller")
    add_sphere("Cap_Dome", prop_hat, (0, 0, 0), (0.16, 0.17, 0.12), m_blue)
    add_box("Cap_Visor", prop_hat, (0, -0.17, -0.02), (0.18, 0.12, 0.015), m_red, bevel=0.005)
    add_cyl("Cap_Pin", prop_hat, (0, 0, 0.13), 0.012, 0.012, 0.04, m_yellow)
    spin = bpy.data.objects.new("Cap_Propeller", None)
    spin.parent = prop_hat
    spin.location = (0, 0, 0.15)
    bpy.context.collection.objects.link(spin)
    add_box("Prop_Blade", spin, (0, 0, 0), (0.24, 0.035, 0.008), m_yellow, bevel=0.002)

    sunglasses = group("Glasses_Cool")
    add_box("SG_LensL", sunglasses, (-0.095, -0.02, 0), (0.11, 0.018, 0.068), m_black, bevel=0.006)
    add_box("SG_LensR", sunglasses, (0.095, -0.02, 0), (0.11, 0.018, 0.068), m_black, bevel=0.006)
    add_box("SG_Bridge", sunglasses, (0, -0.02, 0.015), (0.09, 0.016, 0.018), m_brass)
    add_box("SG_ArmL", sunglasses, (-0.16, 0.09, 0.01), (0.012, 0.20, 0.014), m_black)
    add_box("SG_ArmR", sunglasses, (0.16, 0.09, 0.01), (0.012, 0.20, 0.014), m_black)

    nerd = group("Glasses_Nerd")
    add_torus("NG_FrameL", nerd, (-0.095, -0.02, 0), 0.056, 0.011, m_black, rot=(1.5708, 0, 0))
    add_torus("NG_FrameR", nerd, (0.095, -0.02, 0), 0.056, 0.011, m_black, rot=(1.5708, 0, 0))
    add_box("NG_Bridge", nerd, (0, -0.02, 0.01), (0.07, 0.014, 0.014), m_black)

    bowtie = group("Neck_Bowtie")
    add_cyl("Bow_L", bowtie, (-0.055, 0, 0), 0.048, 0.014, 0.085, m_red, rot=(0, 1.5708, 0))
    add_cyl("Bow_R", bowtie, (0.055, 0, 0), 0.048, 0.014, 0.085, m_red, rot=(0, -1.5708, 0))
    add_sphere("Bow_Knot", bowtie, (0, -0.008, 0), (0.024, 0.024, 0.026), m_red)

    cape = group("Back_Cape")
    add_box("Cape_Cloth", cape, (0, 0.14, -0.26), (0.48, 0.02, 0.68), m_red, rot=(0.24, 0, 0), bevel=0.008)
    add_torus("Cape_Collar", cape, (0, 0.02, 0.06), 0.16, 0.024, m_yellow)

    bpy.ops.export_scene.gltf(
        filepath="public/models/props.glb",
        export_format="GLB",
        export_yup=True,
        export_materials="EXPORT",
    )
    print("Exported public/models/props.glb!")


if __name__ == "__main__":
    build_props()
