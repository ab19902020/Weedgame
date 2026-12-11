# (v1.8.1) Blender 5.1.2 architectural generator for Run the County's 26 pre-built buyable homes.
# Generates 7 high-craft GLB models in www/assets/homes/:
#   1. coastal_villa.glb       (16x12m, 2-storey Mediterranean glass & stucco villa + sea-view balcony + infinity pool deck)
#   2. executive_mansion.glb   (12x9m,  2-storey Sonning-inspired red-brick & limestone executive home + grand portico + hipped slate roof)
#   3. modern_detached.glb     (10x8m,  2-storey contemporary cedar & slate-render detached home + architectural overhang + corner glazing)
#   4. georgian_townhouse.glb  (7.5x8.5m, 3-storey Reading Georgian townhouse + stone lintels + mansard slate roof + wrought-iron railings)
#   5. heritage_cottage.glb    (9x7m,   2-storey Cotswold stone & oak Berkshire country cottage + terracotta roof + brick chimney)
#   6. garage_single.glb       (4.2x6.2m, matching single brick/slate garage annex with animated `garage_door` + coach lanterns)
#   7. garage_double.glb       (6.6x6.2m, luxury double coastal/executive garage with animated `garage_door` + coach lanterns)
#
# Run with Blender 5.1+:
#   blender --background --python tools/homes/build_homes_blender.py

import os
import math
import bpy
import bmesh
from mathutils import Vector

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "www", "assets", "homes"))
os.makedirs(OUT_DIR, exist_ok=True)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, rgba, roughness=0.75, metallic=0.0, emission=None, alpha=1.0):
    mat = bpy.data.materials.get(name)
    if mat:
        return mat
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (rgba[0], rgba[1], rgba[2], 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if alpha < 0.99:
        bsdf.inputs["Alpha"].default_value = alpha
    if emission is not None:
        bsdf.inputs["Emission Color"].default_value = (emission[0], emission[1], emission[2], 1.0)
        bsdf.inputs["Emission Strength"].default_value = 2.0
    return mat


def add_box(name, cx, cy, cz, sx, sy, sz, mat, parent=None):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= sx
        v.co.y *= sy
        v.co.z *= sz
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = (cx, cy, cz)
    obj.data.materials.append(mat)
    bpy.context.scene.collection.objects.link(obj)
    if parent:
        obj.parent = parent
    return obj


def add_cylinder(name, cx, cy, cz, r, h, mat, segs=12):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r, radius2=r, depth=h)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = (cx, cy, cz)
    obj.data.materials.append(mat)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def add_hip_roof(name, cx, cy, z0, w, d, h, ridge_inset, mat):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    hw, hd = w * 0.5, d * 0.5
    rw = max(0.2, hw - ridge_inset)
    v0 = bm.verts.new((-hw, -hd, 0.0))
    v1 = bm.verts.new((hw, -hd, 0.0))
    v2 = bm.verts.new((hw, hd, 0.0))
    v3 = bm.verts.new((-hw, hd, 0.0))
    v4 = bm.verts.new((-rw, 0.0, h))
    v5 = bm.verts.new((rw, 0.0, h))
    bm.faces.new((v0, v1, v5, v4))
    bm.faces.new((v1, v2, v5))
    bm.faces.new((v2, v3, v4, v5))
    bm.faces.new((v3, v0, v4))
    bm.faces.new((v3, v2, v1, v0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = (cx, cy, z0)
    obj.data.materials.append(mat)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def add_gable_roof(name, cx, cy, z0, w, d, h, mat, gable_mat):
    # Roof slopes along Y (front/back eaves), ridge along X
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    hw, hd = w * 0.5, d * 0.5
    v0 = bm.verts.new((-hw, -hd, 0.0))
    v1 = bm.verts.new((hw, -hd, 0.0))
    v2 = bm.verts.new((hw, hd, 0.0))
    v3 = bm.verts.new((-hw, hd, 0.0))
    v4 = bm.verts.new((-hw, 0.0, h))
    v5 = bm.verts.new((hw, 0.0, h))
    f_front = bm.faces.new((v0, v1, v5, v4))
    f_back = bm.faces.new((v2, v3, v4, v5))
    f_left = bm.faces.new((v3, v0, v4))
    f_right = bm.faces.new((v1, v2, v5))
    f_bot = bm.faces.new((v3, v2, v1, v0))
    f_front.material_index = 0
    f_back.material_index = 0
    f_bot.material_index = 0
    f_left.material_index = 1
    f_right.material_index = 1
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    obj.location = (cx, cy, z0)
    obj.data.materials.append(mat)
    obj.data.materials.append(gable_mat)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def add_window(prefix, x, y, z, w, h, face, frame_mat, glass_mat, sill_mat):
    # face: 'front' (y=-hd), 'back' (y=+hd), 'left' (x=-hw), 'right' (x=+hw)
    t = 0.09
    if face in ("front", "back"):
        sign = -1.0 if face == "front" else 1.0
        add_box(f"{prefix}_glass", x, y + sign * 0.03, z, w - 0.14, 0.04, h - 0.14, glass_mat)
        add_box(f"{prefix}_top", x, y + sign * 0.06, z + h * 0.5, w + 0.08, t, 0.09, frame_mat)
        add_box(f"{prefix}_bot", x, y + sign * 0.08, z - h * 0.5, w + 0.16, t + 0.06, 0.10, sill_mat)
        add_box(f"{prefix}_l", x - w * 0.5, y + sign * 0.06, z, 0.08, t, h, frame_mat)
        add_box(f"{prefix}_r", x + w * 0.5, y + sign * 0.06, z, 0.08, t, h, frame_mat)
        add_box(f"{prefix}_mull", x, y + sign * 0.06, z, 0.045, t * 0.8, h - 0.1, frame_mat)
        add_box(f"{prefix}_trans", x, y + sign * 0.06, z + h * 0.12, w - 0.1, t * 0.8, 0.045, frame_mat)
    else:
        sign = -1.0 if face == "left" else 1.0
        add_box(f"{prefix}_glass", x + sign * 0.03, y, z, 0.04, w - 0.14, h - 0.14, glass_mat)
        add_box(f"{prefix}_top", x + sign * 0.06, y, z + h * 0.5, t, w + 0.08, 0.09, frame_mat)
        add_box(f"{prefix}_bot", x + sign * 0.08, y, z - h * 0.5, t + 0.06, w + 0.16, 0.10, sill_mat)
        add_box(f"{prefix}_l", x + sign * 0.06, y - w * 0.5, z, t, 0.08, h, frame_mat)
        add_box(f"{prefix}_r", x + sign * 0.06, y + w * 0.5, z, t, 0.08, h, frame_mat)
        add_box(f"{prefix}_mull", x + sign * 0.06, y, z, t * 0.8, 0.045, h - 0.1, frame_mat)


def add_front_door_portico(x, y_front, door_mat, trim_mat, lamp_mat, stone_mat, grand=False):
    # Front door recessed into front facade at y_front (facing -Y in Blender = +Z/-Z mapped cleanly)
    add_box("door_frame", x, y_front - 0.05, 1.18, 1.38, 0.14, 2.36, trim_mat)
    add_box("door_leaf", x, y_front - 0.03, 1.12, 1.08, 0.08, 2.18, door_mat)
    add_box("door_step", x, y_front - 0.42, 0.09, 2.0 if grand else 1.6, 0.85, 0.18, stone_mat)
    if grand:
        add_cylinder("portico_col_l", x - 1.05, y_front - 0.85, 1.45, 0.14, 2.75, stone_mat)
        add_cylinder("portico_col_r", x + 1.05, y_front - 0.85, 1.45, 0.14, 2.75, stone_mat)
        add_box("portico_roof", x, y_front - 0.52, 2.92, 2.65, 1.15, 0.24, stone_mat)
        add_box("portico_cornice", x, y_front - 0.55, 3.08, 2.82, 1.25, 0.10, trim_mat)
    else:
        add_box("porch_canopy", x, y_front - 0.42, 2.55, 1.95, 0.85, 0.14, trim_mat)
    # Coach lanterns on either side
    for sx in (-0.88, 0.88):
        add_box(f"lantern_cap_{sx}", x + sx, y_front - 0.16, 2.02, 0.16, 0.16, 0.06, trim_mat)
        add_box(f"lantern_glow_{sx}", x + sx, y_front - 0.16, 1.88, 0.12, 0.12, 0.22, lamp_mat)


def add_planters(w, y_front, stone_mat, foliage_mat):
    for sx in (-1, 1):
        px = sx * (w * 0.5 - 0.85)
        add_box(f"planter_box_{sx}", px, y_front - 0.42, 0.28, 0.72, 0.55, 0.56, stone_mat)
        add_cylinder(f"planter_shrub_{sx}", px, y_front - 0.42, 0.72, 0.34, 0.52, foliage_mat, segs=8)


def export_glb(filename):
    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_normals=True,
        export_materials="EXPORT",
    )
    print(f"Exported {filename} ({os.path.getsize(path) // 1024} KB)")


def build_coastal_villa():
    # Reference 16 x 12 x 7.0 m grand Mediterranean glass & white stucco coastal villa
    reset_scene()
    W, D, H = 16.0, 12.0, 7.0
    stucco = make_mat("stucco", (0.95, 0.94, 0.90), roughness=0.72)
    sandstone = make_mat("stone", (0.84, 0.78, 0.67), roughness=0.78)
    cedar = make_mat("cedar", (0.58, 0.36, 0.20), roughness=0.68)
    dark = make_mat("dark_trim", (0.14, 0.16, 0.19), roughness=0.38, metallic=0.35)
    trim = make_mat("trim", (0.96, 0.96, 0.94), roughness=0.45)
    glass = make_mat("glass", (0.12, 0.24, 0.32), roughness=0.08, metallic=0.75, alpha=0.62)
    water = make_mat("water", (0.10, 0.62, 0.72), roughness=0.08, metallic=0.15)
    lamp = make_mat("lamp_glow", (1.0, 0.90, 0.68), roughness=0.2, emission=(1.0, 0.85, 0.52))
    foliage = make_mat("foliage", (0.18, 0.38, 0.16), roughness=0.88)

    # Plinth & subterranean foundation skirt (2.4 m deep below z=0 so downhill slopes never expose a floating edge)
    add_box("foundation_skirt", 0, 0, -1.2, W + 0.42, D + 0.42, 2.4, sandstone)
    add_box("pool_foundation", 0, D * 0.5 + 3.0, -1.2, W + 0.82, 6.02, 2.4, sandstone)
    add_box("plinth", 0, 0, 0.22, W + 0.4, D + 0.4, 0.44, sandstone)
    add_box("body_ground", 0, 0, 1.95, W, D, 3.25, stucco)
    add_box("body_upper", 0, 0.4, 5.2, W - 0.6, D - 0.8, 3.3, stucco)
    # Cedar architectural accent band
    add_box("cedar_inlay", -W * 0.28, -D * 0.5 - 0.04, 5.2, W * 0.38, 0.12, 3.1, cedar)
    # Cantilevered flat coastal roof with deep eaves
    add_box("roof_slab", 0, 0.15, H + 0.22, W + 1.4, D + 1.4, 0.42, trim)
    add_box("roof_fascia", 0, 0.15, H + 0.46, W + 1.5, D + 1.5, 0.14, dark)
    # Upper floor sea-view balcony & glass balustrade (back faces sea, front faces street)
    add_box("balcony_front", 0, -D * 0.5 - 0.85, 3.55, W - 2.0, 1.7, 0.22, sandstone)
    add_box("balcony_rail_f", 0, -D * 0.5 - 1.62, 4.12, W - 2.0, 0.06, 0.95, glass)
    add_box("balcony_cap_f", 0, -D * 0.5 - 1.62, 4.62, W - 1.95, 0.10, 0.06, dark)
    # Rear infinity pool terrace overlooking the sea
    add_box("pool_deck", 0, D * 0.5 + 3.0, 0.18, W + 0.8, 6.0, 0.36, sandstone)
    add_box("pool_water", 0, D * 0.5 + 3.2, 0.38, W * 0.58, 3.4, 0.08, water)
    add_box("balcony_rear", 0, D * 0.5 + 0.95, 3.55, W - 1.2, 1.9, 0.22, sandstone)
    add_box("balcony_rail_r", 0, D * 0.5 + 1.84, 4.12, W - 1.2, 0.06, 0.95, glass)

    add_front_door_portico(0, -D * 0.5, cedar, dark, lamp, sandstone, grand=True)
    # Panoramic coastal windows
    for x in (-5.2, 5.2):
        add_window(f"wf0_{x}", x, -D * 0.5, 1.85, 3.0, 2.2, "front", dark, glass, sandstone)
    for x in (-4.8, 0.0, 4.8):
        add_window(f"wf1_{x}", x, -D * 0.5 + 0.4, 5.15, 3.2, 2.2, "front", dark, glass, sandstone)
        add_window(f"wb1_{x}", x, D * 0.5, 5.15, 3.4, 2.3, "back", dark, glass, sandstone)
        add_window(f"wb0_{x}", x, D * 0.5, 1.85, 3.4, 2.3, "back", dark, glass, sandstone)
    for y in (-2.8, 2.8):
        add_window(f"wl0_{y}", -W * 0.5, y, 1.85, 2.4, 2.0, "left", dark, glass, sandstone)
        add_window(f"wr0_{y}", W * 0.5, y, 1.85, 2.4, 2.0, "right", dark, glass, sandstone)
        add_window(f"wl1_{y}", -W * 0.5 + 0.3, y, 5.15, 2.4, 2.0, "left", dark, glass, sandstone)
        add_window(f"wr1_{y}", W * 0.5 - 0.3, y, 5.15, 2.4, 2.0, "right", dark, glass, sandstone)
    add_planters(W, -D * 0.5, sandstone, foliage)
    export_glb("coastal_villa.glb")


def build_executive_mansion():
    # Reference 12 x 9 x 6.8 m Sonning-inspired red-brick & Cotswold stone executive home
    reset_scene()
    W, D, H = 12.0, 9.0, 6.8
    brick = make_mat("brick", (0.56, 0.25, 0.18), roughness=0.86)
    stone = make_mat("stone", (0.86, 0.82, 0.74), roughness=0.76)
    slate = make_mat("slate", (0.20, 0.22, 0.26), roughness=0.70, metallic=0.08)
    trim = make_mat("trim", (0.94, 0.93, 0.90), roughness=0.48)
    door = make_mat("door_wood", (0.14, 0.22, 0.32), roughness=0.42)
    glass = make_mat("glass", (0.12, 0.18, 0.24), roughness=0.06, metallic=0.82, alpha=0.60)
    lamp = make_mat("lamp_glow", (1.0, 0.88, 0.62), roughness=0.2, emission=(1.0, 0.82, 0.48))
    foliage = make_mat("foliage", (0.17, 0.34, 0.15), roughness=0.88)

    add_box("foundation_skirt", 0, 0, -1.2, W + 0.22, D + 0.22, 2.4, stone)
    add_box("plinth", 0, 0, 0.22, W + 0.2, D + 0.2, 0.44, stone)
    add_box("body", 0, 0, H * 0.5, W, D, H, brick)
    add_box("string_course", 0, 0, 3.45, W + 0.18, D + 0.18, 0.20, stone)
    add_box("eaves_cornice", 0, 0, H - 0.10, W + 0.35, D + 0.35, 0.22, stone)
    # Stone quoins on all 4 corners
    for sx in (-1, 1):
        for sy in (-1, 1):
            for k in range(8):
                add_box(f"quoin_{sx}_{sy}_{k}", sx * (W * 0.5 + 0.02), sy * (D * 0.5 + 0.02), 0.7 + k * 0.78, 0.36, 0.36, 0.36, stone)
    add_hip_roof("roof", 0, 0, H, W + 0.9, D + 0.9, 2.75, 2.8, slate)
    # Twin brick chimneys
    for sx in (-1, 1):
        add_box(f"chimney_{sx}", sx * (W * 0.36), 0.3, H + 1.9, 0.85, 0.85, 2.4, brick)
        add_box(f"chimney_cap_{sx}", sx * (W * 0.36), 0.3, H + 3.15, 0.98, 0.98, 0.14, stone)

    add_front_door_portico(0, -D * 0.5, door, trim, lamp, stone, grand=True)
    for x in (-3.8, 3.8):
        add_window(f"wf0_{x}", x, -D * 0.5, 1.75, 2.1, 1.75, "front", trim, glass, stone)
    for x in (-3.8, 0.0, 3.8):
        add_window(f"wf1_{x}", x, -D * 0.5, 5.05, 1.9, 1.65, "front", trim, glass, stone)
        add_window(f"wb0_{x}", x, D * 0.5, 1.75, 2.0, 1.75, "back", trim, glass, stone)
        add_window(f"wb1_{x}", x, D * 0.5, 5.05, 1.9, 1.65, "back", trim, glass, stone)
    for y in (-2.0, 2.0):
        add_window(f"wl0_{y}", -W * 0.5, y, 1.75, 1.6, 1.6, "left", trim, glass, stone)
        add_window(f"wr0_{y}", W * 0.5, y, 1.75, 1.6, 1.6, "right", trim, glass, stone)
        add_window(f"wl1_{y}", -W * 0.5, y, 5.05, 1.5, 1.5, "left", trim, glass, stone)
        add_window(f"wr1_{y}", W * 0.5, y, 5.05, 1.5, 1.5, "right", trim, glass, stone)
    add_planters(W, -D * 0.5, stone, foliage)
    export_glb("executive_mansion.glb")


def build_modern_detached():
    # Reference 10 x 8 x 6.4 m contemporary Berkshire detached home (white render + cedar + charcoal slate)
    reset_scene()
    W, D, H = 10.0, 8.0, 6.4
    render = make_mat("stucco", (0.91, 0.90, 0.87), roughness=0.76)
    cedar = make_mat("cedar", (0.60, 0.37, 0.21), roughness=0.70)
    slate = make_mat("slate", (0.18, 0.20, 0.24), roughness=0.68, metallic=0.10)
    dark = make_mat("dark_trim", (0.15, 0.17, 0.20), roughness=0.38, metallic=0.35)
    stone = make_mat("stone", (0.76, 0.75, 0.72), roughness=0.80)
    glass = make_mat("glass", (0.12, 0.20, 0.28), roughness=0.06, metallic=0.82, alpha=0.60)
    lamp = make_mat("lamp_glow", (1.0, 0.90, 0.65), roughness=0.2, emission=(1.0, 0.85, 0.50))
    foliage = make_mat("foliage", (0.18, 0.36, 0.16), roughness=0.88)

    add_box("foundation_skirt", 0, 0, -1.2, W + 0.18, D + 0.18, 2.4, stone)
    add_box("plinth", 0, 0, 0.18, W + 0.16, D + 0.16, 0.36, stone)
    add_box("body_low", 0, 0, 1.68, W, D, 3.05, render)
    add_box("body_high", 0, 0, 4.82, W, D, 3.22, cedar)
    add_box("band", 0, 0, 3.22, W + 0.18, D + 0.18, 0.16, dark)
    add_gable_roof("roof", 0, 0, H, W + 0.7, D + 0.8, 2.25, slate, cedar)

    add_front_door_portico(0, -D * 0.5, dark, dark, lamp, stone, grand=False)
    for x in (-3.2, 3.2):
        add_window(f"wf0_{x}", x, -D * 0.5, 1.65, 2.2, 1.85, "front", dark, glass, stone)
        add_window(f"wf1_{x}", x, -D * 0.5, 4.75, 2.2, 1.75, "front", dark, glass, stone)
        add_window(f"wb0_{x}", x, D * 0.5, 1.65, 2.4, 1.9, "back", dark, glass, stone)
        add_window(f"wb1_{x}", x, D * 0.5, 4.75, 2.2, 1.75, "back", dark, glass, stone)
    add_window("wf1_mid", 0, -D * 0.5, 4.75, 1.5, 1.75, "front", dark, glass, stone)
    for y in (-1.8, 1.8):
        add_window(f"wl0_{y}", -W * 0.5, y, 1.65, 1.5, 1.5, "left", dark, glass, stone)
        add_window(f"wr0_{y}", W * 0.5, y, 1.65, 1.5, 1.5, "right", dark, glass, stone)
    add_planters(W, -D * 0.5, stone, foliage)
    export_glb("modern_detached.glb")


def build_georgian_townhouse():
    # Reference 7.5 x 8.5 x 7.4 m Reading town-centre Georgian brick townhouse
    reset_scene()
    W, D, H = 7.5, 8.5, 7.4
    brick = make_mat("brick", (0.50, 0.24, 0.19), roughness=0.88)
    stone = make_mat("stone", (0.88, 0.85, 0.78), roughness=0.75)
    slate = make_mat("slate", (0.20, 0.21, 0.24), roughness=0.72)
    trim = make_mat("trim", (0.95, 0.94, 0.92), roughness=0.45)
    door = make_mat("door_wood", (0.10, 0.12, 0.15), roughness=0.35)
    dark = make_mat("dark_trim", (0.12, 0.13, 0.15), roughness=0.42, metallic=0.6)
    glass = make_mat("glass", (0.12, 0.17, 0.22), roughness=0.06, metallic=0.82, alpha=0.60)
    lamp = make_mat("lamp_glow", (1.0, 0.88, 0.62), roughness=0.2, emission=(1.0, 0.82, 0.48))

    add_box("foundation_skirt", 0, 0, -1.2, W + 0.14, D + 0.14, 2.4, stone)
    add_box("plinth", 0, 0, 0.22, W + 0.12, D + 0.12, 0.44, stone)
    add_box("body", 0, 0, H * 0.5, W, D, H, brick)
    add_box("parapet", 0, 0, H + 0.25, W + 0.20, D + 0.20, 0.50, brick)
    add_box("coping", 0, 0, H + 0.54, W + 0.28, D + 0.28, 0.10, stone)
    add_hip_roof("mansard", 0, 0, H + 0.42, W - 0.2, D - 0.2, 1.65, 1.8, slate)
    add_front_door_portico(-1.8, -D * 0.5, door, trim, lamp, stone, grand=False)
    # Georgian sash windows with stone lintels
    for z in (1.75, 4.35, 6.25):
        for x in (-1.8, 0.35, 2.25):
            if z < 2.2 and x < -1.0:
                continue
            add_window(f"wf_{z}_{x}", x, -D * 0.5, z, 1.25, 1.65 if z < 5.5 else 1.2, "front", trim, glass, stone)
            add_window(f"wb_{z}_{x}", x, D * 0.5, z, 1.25, 1.5, "back", trim, glass, stone)
    # Wrought-iron street railings
    add_box("rail_top", 1.1, -D * 0.5 - 0.75, 0.95, W * 0.62, 0.05, 0.05, dark)
    for k in range(11):
        add_box(f"rail_p_{k}", -1.0 + k * 0.42, -D * 0.5 - 0.75, 0.50, 0.03, 0.03, 0.92, dark)
    export_glb("georgian_townhouse.glb")


def build_heritage_cottage():
    # Reference 9 x 7 x 5.6 m Cotswold stone Berkshire country cottage + terracotta roof + chimney
    reset_scene()
    W, D, H = 9.0, 7.0, 5.6
    stone = make_mat("stone", (0.78, 0.71, 0.58), roughness=0.84)
    terra = make_mat("terracotta", (0.58, 0.26, 0.17), roughness=0.78)
    oak = make_mat("cedar", (0.34, 0.22, 0.14), roughness=0.74)
    trim = make_mat("trim", (0.93, 0.91, 0.86), roughness=0.52)
    glass = make_mat("glass", (0.14, 0.20, 0.24), roughness=0.08, metallic=0.80, alpha=0.60)
    lamp = make_mat("lamp_glow", (1.0, 0.86, 0.58), roughness=0.2, emission=(1.0, 0.80, 0.45))
    foliage = make_mat("foliage", (0.18, 0.36, 0.15), roughness=0.88)

    add_box("foundation_skirt", 0, 0, -1.2, W + 0.12, D + 0.12, 2.4, stone)
    add_box("body", 0, 0, H * 0.5, W, D, H, stone)
    add_gable_roof("roof", 0, 0, H, W + 0.7, D + 0.8, 2.6, terra, stone)
    add_box("chimney", W * 0.38, 0.2, H + 1.85, 0.85, 0.85, 2.3, stone)
    add_box("chimney_cap", W * 0.38, 0.2, H + 3.05, 0.96, 0.96, 0.14, terra)
    add_front_door_portico(0, -D * 0.5, oak, oak, lamp, stone, grand=False)
    for x in (-2.75, 2.75):
        add_window(f"wf0_{x}", x, -D * 0.5, 1.55, 1.75, 1.35, "front", trim, glass, stone)
        add_window(f"wf1_{x}", x, -D * 0.5, 4.15, 1.60, 1.25, "front", trim, glass, stone)
        add_window(f"wb0_{x}", x, D * 0.5, 1.55, 1.75, 1.35, "back", trim, glass, stone)
        add_window(f"wb1_{x}", x, D * 0.5, 4.15, 1.60, 1.25, "back", trim, glass, stone)
    add_window("wf1_c", 0, -D * 0.5, 4.15, 1.30, 1.25, "front", trim, glass, stone)
    add_planters(W, -D * 0.5, stone, foliage)
    export_glb("heritage_cottage.glb")


def build_garage(filename, W, D, H, is_double=False):
    reset_scene()
    brick = make_mat("brick", (0.58, 0.28, 0.20), roughness=0.86)
    stucco = make_mat("stucco", (0.93, 0.92, 0.88), roughness=0.74)
    slate = make_mat("slate", (0.20, 0.22, 0.26), roughness=0.72)
    door_steel = make_mat("door_steel", (0.86, 0.86, 0.84), roughness=0.40, metallic=0.35)
    trim = make_mat("trim", (0.94, 0.94, 0.92), roughness=0.48)
    conc = make_mat("stone", (0.58, 0.57, 0.55), roughness=0.90)
    lamp = make_mat("lamp_glow", (1.0, 0.88, 0.62), roughness=0.2, emission=(1.0, 0.82, 0.48))

    wall_mat = stucco if is_double else brick
    t = 0.24
    # Deep concrete foundation base + floor slab (never floats on sloped driveways)
    add_box("foundation_skirt", 0, 0, -1.2, W + 0.04, D + 0.04, 2.4, conc)
    add_box("floor", 0, 0, 0.04, W, D, 0.08, conc)
    # Left, right, back walls & front header (hollow inside so cars drive right in!)
    add_box("wall_l", -W * 0.5 + t * 0.5, 0, H * 0.5, t, D, H, wall_mat)
    add_box("wall_r", W * 0.5 - t * 0.5, 0, H * 0.5, t, D, H, wall_mat)
    add_box("wall_b", 0, D * 0.5 - t * 0.5, H * 0.5, W, t, H, wall_mat)
    door_h = 2.20
    door_w = W - 1.1
    add_box("front_head", 0, -D * 0.5 + t * 0.5, door_h + (H - door_h) * 0.5, W, t, H - door_h, wall_mat)
    pier_w = (W - door_w) * 0.5
    add_box("front_pier_l", -W * 0.5 + pier_w * 0.5, -D * 0.5 + t * 0.5, door_h * 0.5, pier_w, t, door_h, wall_mat)
    add_box("front_pier_r", W * 0.5 - pier_w * 0.5, -D * 0.5 + t * 0.5, door_h * 0.5, pier_w, t, door_h, wall_mat)
    # Named animated up-and-over door mesh (moves up/tilts when opened)
    add_box("garage_door", 0, -D * 0.5 + 0.14, door_h * 0.5, door_w - 0.06, 0.08, door_h - 0.04, door_steel)
    # Roof
    if is_double:
        add_box("roof_slab", 0, 0, H + 0.18, W + 0.5, D + 0.5, 0.36, trim)
    else:
        add_gable_roof("roof", 0, 0, H, W + 0.45, D + 0.45, 1.15, slate, wall_mat)
    # Coach lanterns
    for sx in (-1, 1):
        add_box(f"glamp_{sx}", sx * (W * 0.5 - 0.25), -D * 0.5 - 0.08, 2.05, 0.14, 0.14, 0.22, lamp)
    export_glb(filename)


if __name__ == "__main__":
    print("Blender version:", bpy.app.version_string)
    build_coastal_villa()
    build_executive_mansion()
    build_modern_detached()
    build_georgian_townhouse()
    build_heritage_cottage()
    build_garage("garage_single.glb", 4.2, 6.2, 2.65, is_double=False)
    build_garage("garage_double.glb", 6.6, 6.2, 2.75, is_double=True)
    print("All 7 Blender 5.1.2 home & garage GLBs generated cleanly!")
