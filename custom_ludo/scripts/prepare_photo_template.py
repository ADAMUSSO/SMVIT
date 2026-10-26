"""Run with Blender --background --factory-startup --python this_file.

Derives a smaller, unified prototype from the user's STL. Never overwrites the source.
"""
from pathlib import Path
import hashlib
import json
import bpy
import numpy as np
from mathutils import Vector

project = Path(__file__).resolve().parents[1]
source = project.parent / "model/template_1.stl"
assets = project / "backend/assets"
assets.mkdir(parents=True, exist_ok=True)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bpy.ops.wm.stl_import(filepath=str(source))
mesh_object = bpy.context.object
mesh_object.name = "Ludo photo template"
# Merge overlapping head/body/base into a single surface for this experiment.
remesh = mesh_object.modifiers.new("Unified prototype", "REMESH")
remesh.mode = "VOXEL"
remesh.voxel_size = 0.00012
remesh.use_smooth_shade = True
bpy.ops.object.modifier_apply(modifier=remesh.name)
if len(mesh_object.data.polygons) > 60_000:
    decimate = mesh_object.modifiers.new("Web preview", "DECIMATE")
    decimate.ratio = 60_000 / len(mesh_object.data.polygons)
    decimate.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=decimate.name)
mesh = mesh_object.data
mesh.calc_loop_triangles()
vertices = np.array([mesh_object.matrix_world @ v.co for v in mesh.vertices], dtype=np.float32)
faces = np.array([t.vertices for t in mesh.loop_triangles], dtype=np.int32)
np.savez_compressed(assets / "photo_template.npz", vertices=vertices, faces=faces)
metadata = {"source": "model/template_1.stl", "sourceSha256": hashlib.sha256(source.read_bytes()).hexdigest(),
            "vertices": len(vertices), "triangles": len(faces), "units": "metres",
            "voxelSizeMetres": 0.00012, "camera": {"centerZ": 0.0365, "orthoScale": 0.029, "size": 768}}
(assets / "photo_template.json").write_text(json.dumps(metadata, indent=2) + "\n")
for polygon in mesh.polygons:
    polygon.use_smooth = True
material = bpy.data.materials.new("Neutral geometry")
material.diffuse_color = (0.65, 0.65, 0.65, 1)
mesh.materials.clear()
mesh.materials.append(material)
bpy.ops.object.camera_add(location=(0, -0.12, 0.0365))
camera = bpy.context.object
camera.rotation_euler = (Vector((0, 0, 0.0365)) - camera.location).to_track_quat("-Z", "Y").to_euler()
camera.data.type = "ORTHO"
camera.data.ortho_scale = 0.029
camera.data.clip_start = 0.001
camera.data.clip_end = 1
scene = bpy.context.scene
scene.camera = camera
scene.render.engine = "BLENDER_EEVEE"
scene.render.resolution_x = scene.render.resolution_y = 768
scene.render.resolution_percentage = 100
scene.world.color = (0.25, 0.25, 0.25)
for location, energy, size in [((-0.04, -0.06, 0.08), 0.2, 0.04), ((0.04, -0.04, 0.045), 0.08, 0.04)]:
    bpy.ops.object.light_add(type="AREA", location=location)
    light = bpy.context.object
    light.data.energy = energy
    light.data.shape = "DISK"
    light.data.size = size
    light.rotation_euler = (Vector((0, 0, 0.0365)) - light.location).to_track_quat("-Z", "Y").to_euler()
scene.render.filepath = str(assets / "photo_template_front.png")
bpy.ops.render.render(write_still=True)
print("LUDO_TEMPLATE_PREPARED", json.dumps(metadata), flush=True)
