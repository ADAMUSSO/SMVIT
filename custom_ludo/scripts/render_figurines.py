"""Vyrenderuje figúrky z 3D-model-gpt/clovece_komplet.blend do PNG s priehľadným pozadím.

Výstup spracuje scripts/pack_figurines.py na obrázky pre web (web/assets/figurky).

Z priečinka custom_ludo:
    blender -b 3D-model-gpt/clovece_komplet.blend --python scripts/render_figurines.py -- VÝSTUP [--test]

--test vyrenderuje iba každú hlavu v jej pôvodnej farbe (na kontrolu svetla a orezu).
"""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

SCENE = "POROVNANIE - styri podobizne"
PALETTE = ["#CF3420", "#2B56E0", "#F5B700", "#117F48", "#7B3FD0", "#EE7A14", "#0E8F9C", "#D2367F"]  # web/js/utils.js
VARIANT_COLOR = {0: "#CF3420", 1: "#2B56E0", 2: "#F5B700", 3: "#117F48"}  # pôvodná farba každej hlavy
TURNTABLE_VARIANT, TURNTABLE_COLOR, TURNTABLE_FRAMES = 1, "#2B56E0", 24

WIDTH, HEIGHT = 480, 640
TURN_DEG = -22      # natočenie do trojštvrte profilu, aby bolo vidno, že je to 3D
ELEVATION_DEG = 6   # kamera mierne zhora

args = sys.argv[sys.argv.index("--") + 1:]
out_dir = Path(args[0])
test_only = "--test" in args
out_dir.mkdir(parents=True, exist_ok=True)

scene = bpy.data.scenes[SCENE]
bpy.context.window.scene = scene
figures = sorted((o for o in scene.objects if o.type == "MESH"), key=lambda o: o.name)  # 01–04 = varianty 0–3


def linear(hex_color):
    """sRGB hex → lineárne RGBA pre Principled BSDF."""
    channels = [int(hex_color[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in channels] + [1.0]


def set_base_color(figure, hex_color):
    material = figure.material_slots[0].material  # prvý slot = podstavec vo farbe tímu
    bsdf = next(n for n in material.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = linear(hex_color)
    bsdf.inputs["Roughness"].default_value = 0.42


def bounds(figure):
    points = [figure.matrix_world @ Vector(c) for c in figure.bound_box]
    low = Vector((min(p.x for p in points), min(p.y for p in points), min(p.z for p in points)))
    high = Vector((max(p.x for p in points), max(p.y for p in points), max(p.z for p in points)))
    return low, high


def add_light(name, offset, energy, size, target):
    data = bpy.data.lights.new(name, "AREA")
    data.energy, data.size = energy, size
    light = bpy.data.objects.new(name, data)
    scene.collection.objects.link(light)
    light.location = offset
    light.rotation_euler = (target - Vector(offset)).to_track_quat("-Z", "Y").to_euler()
    return light


def frame(figure):
    """Kamera a svetlá okolo figúrky – rovnaká mierka pre všetky hlavy (36,5 mm = výška záberu)."""
    low, high = bounds(figure)
    center = (low + high) / 2
    center.z = 36.5 / 2 / 1.08 + 0.4  # spoločná zem: všetky figúrky stoja v zábere rovnako
    camera = scene.camera
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = 36.5 * 1.08
    elevation = math.radians(ELEVATION_DEG)
    camera.location = center + Vector((0, -150 * math.cos(elevation), 150 * math.sin(elevation)))
    camera.rotation_euler = (center - camera.location).to_track_quat("-Z", "Y").to_euler()
    return center


def spin(figure, original, center, degrees):
    pivot = Vector((center.x, (bounds(figure)[0].y + bounds(figure)[1].y) / 2, 0))
    figure.matrix_world = Matrix.Translation(pivot) @ Matrix.Rotation(math.radians(degrees), 4, "Z") @ Matrix.Translation(-pivot) @ original


def render(path):
    scene.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    print("RENDERED", path.name, flush=True)


scene.render.engine = "BLENDER_EEVEE"
scene.eevee.use_raytracing = True
scene.render.film_transparent = True
scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = WIDTH, HEIGHT, 100
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Punchy"
scene.view_settings.exposure = 0.45

if scene.world:
    background = next((n for n in scene.world.node_tree.nodes if n.type == "BACKGROUND"), None)
    if background:
        background.inputs[0].default_value = (0.85, 0.87, 0.92, 1)
        background.inputs[1].default_value = 0.45

for variant, figure in enumerate(figures):
    for other in figures:
        other.hide_render = other is not figure
    center = frame(figure)
    lights = [
        add_light("key", center + Vector((-55, -85, 65)), 95000, 70, center),
        add_light("fill", center + Vector((85, -60, 10)), 22000, 90, center),
        add_light("rim", center + Vector((25, 90, 70)), 70000, 45, center),
    ]
    original = figure.matrix_world.copy()
    spin(figure, original, center, TURN_DEG)

    for color in ([VARIANT_COLOR[variant]] if test_only else PALETTE):
        set_base_color(figure, color)
        render(out_dir / f"{variant}-{color[1:].lower()}.png")

    if not test_only and variant == TURNTABLE_VARIANT:
        set_base_color(figure, TURNTABLE_COLOR)
        for i in range(TURNTABLE_FRAMES):
            spin(figure, original, center, i * 360 / TURNTABLE_FRAMES)
            render(out_dir / f"turn-{i:02d}.png")

    figure.matrix_world = original
    for light in lights:
        bpy.data.objects.remove(light)

print("ALL DONE", flush=True)
