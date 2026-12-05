import bpy
import math
import os
import sys
from mathutils import Euler, Vector

OUT_BASE = "/tmp/trailer_shots"
os.makedirs(f"{OUT_BASE}/laptop", exist_ok=True)
os.makedirs(f"{OUT_BASE}/mobile", exist_ok=True)

MODE = sys.argv[-1] if len(sys.argv) > 1 and sys.argv[-1] in ("laptop", "mobile", "test") else "both"

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath="public/models/room.glb")
bpy.ops.import_scene.gltf(filepath="public/models/sam.glb")
bpy.ops.import_scene.gltf(filepath="public/models/props.glb")

scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 8
scene.cycles.max_bounces = 2
scene.cycles.use_denoising = True
scene.render.use_persistent_data = True
scene.view_settings.view_transform = "Standard"
scene.view_settings.exposure = -0.15

# Small patch ONLY on the narrow gap below window sill so Window_Skyline stays 100% visible!
bpy.ops.mesh.primitive_plane_add(size=1.0, location=(-1.05, 1.98, 0.48), rotation=(1.5708, 0, 0))
seam_wall = bpy.context.active_object
seam_wall.scale = (0.35, 0.9, 1.0)
m_wall = bpy.data.materials.new("BackFillWall")
m_wall.use_nodes = True
m_wall.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.58, 0.50, 0.38, 1.0)
seam_wall.data.materials.append(m_wall)

# World ambient sky (kept subtle so colors pop vibrantly!)
world = bpy.data.worlds.new("StudioWorld")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes.get("Background")
if bg:
    bg.inputs[0].default_value = (0.06, 0.08, 0.14, 1.0)
    bg.inputs[1].default_value = 0.65

# Studio Lights
def add_light(name, ltype, loc, rot=(0, 0, 0), energy=120, color=(1, 1, 1), size=1.5):
    ld = bpy.data.lights.new(name, type=ltype)
    ld.energy = energy
    ld.color = color
    if ltype == "AREA":
        ld.size = size
    elif ltype == "POINT":
        ld.shadow_soft_size = size
    obj = bpy.data.objects.new(name, ld)
    scene.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = rot
    return obj, ld

key_obj, key_ld = add_light("KeyLight", "AREA", (-2.2, -2.8, 3.2), (0.85, 0.1, -0.65), energy=145, color=(1.0, 0.92, 0.80), size=2.2)
fill_obj, fill_ld = add_light("FillLight", "AREA", (2.0, -2.5, 1.8), (1.15, 0.0, 0.65), energy=65, color=(0.88, 0.94, 1.0), size=2.2)
rim_obj, rim_ld = add_light("RimLight", "AREA", (1.9, 1.6, 2.5), (2.2, 0.0, 2.4), energy=110, color=(0.55, 0.82, 1.0), size=1.8)
fx_obj, fx_ld = add_light("FXLight", "POINT", (0.0, -1.2, 1.3), energy=0, color=(1.0, 0.5, 0.1), size=0.6)

# Camera
cam_data = bpy.data.cameras.new("TrailerCam")
cam_obj = bpy.data.objects.new("TrailerCam", cam_data)
scene.collection.objects.link(cam_obj)
scene.camera = cam_obj

arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
sam_meshes = [o for o in bpy.data.objects if o.type == "MESH" and o.find_armature() == arm]

prop_roots = {}
for name in [
    "Back_Cape", "Glasses_Cool", "Glasses_Nerd", "Hat_Crown", "Hat_Propeller", "Hat_Wizard",
    "Neck_Bowtie", "Prop_AirBlower", "Prop_Bomb", "Prop_BubbleWand", "Prop_Drum", "Prop_Fan",
    "Prop_Food_Apple", "Prop_Food_Chili", "Prop_Food_Donut", "Prop_Food_IceCream", "Prop_Food_Pizza",
    "Prop_FreezeRay", "Prop_Guitar", "Prop_Hammer", "Prop_Microphone", "Prop_PaintCannon",
    "Prop_Slingshot", "Prop_SpringGlove"
]:
    obj = bpy.data.objects.get(name)
    if obj:
        prop_roots[name] = obj

def set_tree_visible(obj, vis):
    obj.hide_render = not vis
    for c in obj.children:
        set_tree_visible(c, vis)

def hide_all_props():
    for o in prop_roots.values():
        set_tree_visible(o, False)

def show_prop_world(name, loc=(0, 0, 0), rot=(0, 0, 0), scale=1.0):
    o = prop_roots.get(name)
    if not o:
        return
    set_tree_visible(o, True)
    o.parent = None
    o.location = loc
    o.rotation_mode = "XYZ"
    o.rotation_euler = rot
    o.scale = (scale, scale, scale)

def reset_sam():
    arm.location = (0, 0, 0)
    arm.rotation_euler = (0, 0, 0)
    arm.scale = (1, 1, 1)
    for pb in arm.pose.bones:
        pb.rotation_mode = "XYZ"
        pb.rotation_euler = (0, 0, 0)
        pb.location = (0, 0, 0)
    for sm in sam_meshes:
        if sm.data.shape_keys:
            for kb in sm.data.shape_keys.key_blocks:
                kb.value = 0.0

def pose_bone(name, rx=0.0, ry=0.0, rz=0.0):
    pb = arm.pose.bones.get(name)
    if pb:
        pb.rotation_mode = "XYZ"
        pb.rotation_euler = (rx, ry, rz)

def set_morph(name, val):
    for sm in sam_meshes:
        if sm.data.shape_keys and name in sm.data.shape_keys.key_blocks:
            sm.data.shape_keys.key_blocks[name].value = val

def point_cam(loc, target, lens=35):
    cam_obj.location = Vector(loc)
    direction = Vector(target) - Vector(loc)
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    cam_data.lens = lens

def setup_shot(idx):
    reset_sam()
    hide_all_props()
    fx_ld.energy = 0
    rim_ld.color = (0.55, 0.82, 1.0)
    rim_ld.energy = 110
    key_ld.energy = 145

    if idx == 1:
        # Shot 1: MEET SAM! Cheerful grin, waving high with left paw + propeller cap!
        pose_bone("Head", -0.04, 0.12, 0.06)
        pose_bone("UpperArmL", 0.25, 0.0, -2.15)
        pose_bone("ForearmL", 0.0, 0.0, -0.35)
        pose_bone("UpperArmR", 0.1, 0.0, 0.35)
        pose_bone("Tail_1", 0.2, 0.4, 0.0)
        set_morph("mouth_smile", 1.0)
        set_morph("eyes_happy", 0.25)
        show_prop_world("Hat_Propeller", loc=(0.0, -0.02, 1.34), rot=(0.0, 0.0, 0.25), scale=1.06)
        return ((0.18, -2.65, 1.05), (0.0, 0.0, 0.82), 34)

    elif idx == 2:
        # Shot 2: GIANT HAMMER BONK!
        set_morph("belly_squash", 0.78)
        set_morph("eyes_wide", 1.0)
        set_morph("mouth_o", 0.9)
        pose_bone("Head", 0.15, 0, -0.15)
        pose_bone("UpperArmL", 0.3, 0, -1.35)
        pose_bone("UpperArmR", 0.3, 0, 1.35)
        show_prop_world("Prop_Hammer", loc=(0.48, -0.12, 0.62), rot=(0.1, 0.62, 0.0), scale=1.05)
        fx_obj.location = (0.0, -0.6, 1.4)
        fx_ld.color = (1.0, 0.82, 0.15)
        fx_ld.energy = 90
        return ((-0.25, -2.55, 1.1), (0.05, 0.0, 0.82), 34)

    elif idx == 3:
        # Shot 3: BOMB BLAST SHOCK!
        arm.location = (0.05, 0.14, 0.14)
        arm.rotation_euler = (-0.22, 0.14, 0.06)
        pose_bone("Spine", -0.32, 0, 0)
        pose_bone("Head", -0.25, 0, 0)
        pose_bone("UpperArmL", 0.25, 0, -1.65)
        pose_bone("UpperArmR", 0.25, 0, 1.65)
        set_morph("eyes_wide", 1.0)
        set_morph("mouth_o", 1.0)
        set_morph("fur_spike", 0.95)
        show_prop_world("Prop_Bomb", loc=(-0.44, -0.45, 0.12), rot=(0.2, 0.3, 0.2), scale=1.25)
        fx_obj.location = (-0.38, -0.5, 0.45)
        fx_ld.color = (1.0, 0.30, 0.05)
        fx_ld.energy = 240
        return ((0.32, -2.65, 1.02), (-0.05, 0.0, 0.80), 34)

    elif idx == 4:
        # Shot 4: ACOUSTIC GUITAR + COOL SHADES!
        pose_bone("Head", -0.04, -0.15, -0.06)
        pose_bone("UpperArmL", -0.65, 0.25, -0.25)
        pose_bone("UpperArmR", -0.65, -0.25, 0.25)
        pose_bone("ForearmR", -0.5, 0, 0.4)
        set_morph("mouth_smile", 0.95)
        show_prop_world("Glasses_Cool", loc=(0.0, -0.25, 1.155), rot=(0.0, 0.0, 0.0), scale=1.18)
        show_prop_world("Prop_Guitar", loc=(0.02, -0.31, 0.64), rot=(0.06, 0.50, 0.10), scale=1.02)
        rim_ld.color = (0.2, 0.9, 1.0)
        rim_ld.energy = 190
        return ((-0.22, -2.45, 1.0), (0.0, 0.0, 0.82), 36)

    elif idx == 5:
        # Shot 5: WIZARD CAPE + ZERO-G MAGIC!
        arm.location = (0, 0, 0.22)
        arm.rotation_euler = (0.08, -0.12, -0.06)
        pose_bone("UpperArmL", 0.2, 0, -1.9)
        pose_bone("UpperArmR", 0.2, 0, 1.65)
        pose_bone("ThighL", -0.35, 0, -0.15)
        pose_bone("ThighR", 0.25, 0, 0.15)
        set_morph("eyes_wide", 0.75)
        set_morph("mouth_smile", 0.9)
        show_prop_world("Hat_Wizard", loc=(0.0, 0.01, 1.56), rot=(-0.08, -0.06, 0.0), scale=1.08)
        show_prop_world("Back_Cape", loc=(0.0, 0.19, 1.04), rot=(0.15, 0.0, 0.0), scale=1.05)
        fx_obj.location = (0.4, -0.8, 1.45)
        fx_ld.color = (0.65, 0.2, 1.0)
        fx_ld.energy = 85
        return ((0.2, -2.75, 1.15), (0.0, 0.0, 0.95), 34)

    elif idx == 6:
        # Shot 6: DISCO DANCE PARTY + CROWN!
        arm.rotation_euler = (0, 0, 0.22)
        pose_bone("Spine", 0.08, 0.25, -0.15)
        pose_bone("Head", -0.06, -0.2, 0.12)
        pose_bone("UpperArmL", 0.15, 0, -2.35)
        pose_bone("UpperArmR", 0.1, 0, 0.55)
        pose_bone("ThighL", -0.35, 0, -0.2)
        set_morph("mouth_smile", 1.0)
        set_morph("eyes_happy", 0.25)
        show_prop_world("Hat_Crown", loc=(0.0, -0.02, 1.35), rot=(0.0, 0.0, 0.2), scale=1.08)
        show_prop_world("Neck_Bowtie", loc=(0.0, -0.21, 0.86), rot=(0.0, 0.0, 0.15), scale=1.1)
        fx_obj.location = (-0.8, -0.9, 1.8)
        fx_ld.color = (1.0, 0.2, 0.75)
        fx_ld.energy = 200
        rim_ld.color = (0.1, 0.95, 0.85)
        rim_ld.energy = 200
        return ((0.0, -2.6, 1.0), (0.0, 0.0, 0.84), 34)

    else:
        # Shot 7: SUPERHERO FINALE POSE!
        pose_bone("Chest", -0.12, 0, 0)
        pose_bone("Head", -0.08, 0.12, 0)
        pose_bone("UpperArmL", 0.15, 0, -2.2)
        pose_bone("UpperArmR", 0.1, 0, 0.75)
        set_morph("mouth_smile", 1.0)
        set_morph("eyes_happy", 0.5)
        show_prop_world("Hat_Crown", loc=(0.0, -0.02, 1.35), rot=(0.0, 0.0, 0.0), scale=1.08)
        show_prop_world("Glasses_Cool", loc=(0.0, -0.25, 1.155), rot=(0.0, 0.0, 0.0), scale=1.18)
        show_prop_world("Back_Cape", loc=(0.0, 0.18, 0.82), rot=(0.12, 0.0, 0.0), scale=1.05)
        fx_obj.location = (0.0, -1.2, 1.6)
        fx_ld.color = (1.0, 0.85, 0.3)
        fx_ld.energy = 120
        return ((0.0, -2.55, 1.0), (0.0, 0.0, 0.84), 35)

def render_mode(mode_name, rx, ry, lens_scale, shots=None):
    scene.render.resolution_x = rx
    scene.render.resolution_y = ry
    for i in (shots or range(1, 8)):
        cam_loc, target, lens = setup_shot(i)
        point_cam(cam_loc, target, lens=lens * lens_scale)
        out = f"{OUT_BASE}/{mode_name}/shot_{i}.png"
        scene.render.filepath = out
        bpy.ops.render.render(write_still=True)
        print(f"Rendered {out}")

if MODE == "test":
    render_mode("laptop", 960, 540, 1.0, shots=[1, 4])
elif MODE in ("laptop", "both"):
    render_mode("laptop", 1024, 576, 1.0)
if MODE in ("mobile", "both"):
    render_mode("mobile", 576, 1024, 1.05)
