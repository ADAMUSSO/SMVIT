"""Vyrenderuje obrázky do galérie produktu: celá sada, samotná doska a detail hlavy.

Z priečinka custom_ludo:
    blender -b 3D-model-gpt/clovece_komplet.blend --python scripts/render_gallery.py -- VÝSTUP
Potom scripts/pack_figurines.py VÝSTUP.
"""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

GAME_SCENE = "HRA - doska a 16 figurok"
PORTRAIT_SCENE = "POROVNANIE - styri podobizne"
SIZE = 720

out_dir = Path(sys.argv[sys.argv.index("--") + 1])
out_dir.mkdir(parents=True, exist_ok=True)


def setup(scene):
    bpy.context.window.scene = scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.eevee.use_raytracing = True
    scene.render.film_transparent = True
    scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = SIZE, SIZE, 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Punchy"
    scene.view_settings.exposure = 0.45
    if scene.world:
        background = next((n for n in scene.world.node_tree.nodes if n.type == "BACKGROUND"), None)
        if background:
            background.inputs[0].default_value = (0.85, 0.87, 0.92, 1)
            background.inputs[1].default_value = 0.55
    for name, rotation, energy in (("key", (50, 0, -35), 3.2), ("rim", (60, 0, 150), 1.6)):
        data = bpy.data.lights.new(name, "SUN")
        data.energy, data.angle = energy, math.radians(14)
        sun = bpy.data.objects.new(name, data)
        scene.collection.objects.link(sun)
        sun.rotation_euler = [math.radians(a) for a in rotation]


def render(scene, name):
    scene.render.filepath = str(out_dir / f"{name}.png")
    bpy.ops.render.render(write_still=True)
    print("RENDERED", name, flush=True)


game = bpy.data.scenes[GAME_SCENE]
setup(game)
game.camera.data.ortho_scale = 490
render(game, "sada")
for obj in game.objects:
    if obj.name.startswith("HRAC "):
        obj.hide_render = True
render(game, "doska")

portraits = bpy.data.scenes[PORTRAIT_SCENE]
setup(portraits)
figures = sorted((o for o in portraits.objects if o.type == "MESH"), key=lambda o: o.name)
figure = figures[1]  # okuliare a fúzy
for other in figures:
    other.hide_render = other is not figure
points = [figure.matrix_world @ Vector(c) for c in figure.bound_box]
target = Vector((sum(p.x for p in points) / 8, sum(p.y for p in points) / 8, 26.5))
camera = portraits.camera
camera.data.type = "ORTHO"
camera.data.ortho_scale = 21
azimuth = math.radians(22)
camera.location = target + Vector((-150 * math.sin(azimuth), -150 * math.cos(azimuth), 12))
camera.rotation_euler = (target - camera.location).to_track_quat("-Z", "Y").to_euler()
render(portraits, "detail")

print("ALL DONE", flush=True)
