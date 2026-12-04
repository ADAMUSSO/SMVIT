"""Generate Hravo's fixed catalog with Blender, from the project directory.

blender -b -t 2 --python-exit-code 1 --python scripts/build_catalog.py
"""
import json
import math
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

OUTPUT = Path(__file__).resolve().parents[1] / "web/assets/catalog"
# Stylized versions of the portrait, glasses, long hair and beard from
# clovece_komplet.blend. Keep the 16 mm base of those gallery figures.
CHARACTERS = (
    ("boy", "Chlapec", ("Krátke", "Ofina"), (5.9, 5.1, 7.3), "child"),
    ("girl", "Dievča", ("Mikádo", "Dva drdoly"), (5.7, 5.1, 7.2), "child"),
    ("mother", "Mama", ("Dlhé", "Drdol"), (5.7, 5.1, 7.6), "adult"),
    ("father", "Oco", ("Na bok", "Krátke"), (6.2, 5.5, 7.6), "adult"),
    ("grandfather", "Dedo", ("Kúty", "Plešina"), (6.1, 5.4, 7.5), "elder"),
    ("grandmother", "Babka", ("Vlny", "Drdol"), (5.8, 5.15, 7.5), "elder"),
)
HEAD_Z = 26.3


def ellipsoid(location, scale, tilt=0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, location=location)
    obj = bpy.context.object
    obj.scale = scale
    obj.rotation_euler.y = math.radians(tilt)
    return obj


def cylinder(bottom, top, radius_bottom, radius_top):
    bpy.ops.mesh.primitive_cone_add(
        vertices=64, radius1=radius_bottom, radius2=radius_top,
        depth=top - bottom, location=(0, 0, (top + bottom) / 2),
    )
    return bpy.context.object


def tube(points, radius, closed=False):
    for start, end in zip(points, points[1:] + (points[:1] if closed else [])):
        a, b = Vector(start), Vector(end)
        bpy.ops.mesh.primitive_cylinder_add(
            vertices=12, radius=radius, depth=(b - a).length + radius,
            location=(a + b) / 2,
        )
        bpy.context.object.rotation_euler = (b - a).to_track_quat("Z", "Y").to_euler()


def portrait(key, head, age, alternate, glasses):
    x, y, z = head
    cylinder(0, 2.4, 8, 8)
    cylinder(2.2, 5.0, 8, 6.4)
    cylinder(4.5, 15.9, 6.6, 3.6)
    ellipsoid((0, 0.4, 16.8), (5.1, 4.0, 4.0))
    cylinder(17.3, 22.1, 3.1, 3.5)
    ellipsoid((0, 0, HEAD_Z), head)
    for side in (-1, 1):
        ellipsoid((side * (x - 0.15), 0.1, 25.9), (1.3, 1.65, 2.2))
        ellipsoid((side * 2.25, -y + 0.4, 27.1), (0.85, 0.69, 0.83))
        if age == "child":
            ellipsoid((side * 2.6, -y + 0.78, 24.9), (1.65, 0.85, 1.2))
    ellipsoid((0, -y + 0.25, 25.75), (1.08, 1.52, 1.25))
    ellipsoid((0, -y + 0.47, 23.8), (1.6, 0.77, 0.68))

    if key == "grandfather":
        for side in (-1, 1):
            ellipsoid((side * (x - 0.95), 1.5, 28.6), (1.75, 4.0, 3.45), side * 16)
        ellipsoid((0, -2.05, 21.8), (4.65, 3.3, 3.4))
        if not alternate:
            ellipsoid((-1.4, 0.8, 32.7), (4.85, 4.6, 2.3), -12)
    elif key in ("girl", "mother", "grandmother"):
        ellipsoid((0, 0.9, 30.75), (x + 0.45, y + 0.15, 4.45))
        ellipsoid((-2.0, -2.85, 30.95), (3.85, 2.45, 2.5), -29)
        if alternate:
            if key == "girl":
                for side in (-1, 1):
                    ellipsoid((side * 4.45, 1.15, 32.3), (2.65, 2.6, 2.65))
            else:
                ellipsoid((0.2, 3.7, 34.05), (3.45, 3.15, 3.15))
        else:
            length = {"girl": 5.45, "mother": 8.25, "grandmother": 4.1}[key]
            for side in (-1, 1):
                ellipsoid((side * 4.55, 1.9, 25.1), (2.15, 3.05, length), side * -11)
                if key == "grandmother":
                    ellipsoid((side * 3.75, -0.3, 29.8), (2.55, 2.75, 3.5), side * 22)
    else:
        crown_height = 3.75 if (key == "boy") != alternate else 4.8
        ellipsoid((0, 0.65, 30.8), (x + 0.22, y + 0.12, crown_height))
        if (key == "boy") == alternate:
            ellipsoid((-1.7, -2.45, 31.7), (4.1, 2.85, 2.9), -29)
        if key == "father":
            ellipsoid((0, -2.2, 22.4), (3.35, 2.65, 2.35))

    if glasses:
        for side in (-1, 1):
            ring = [
                (side * 2.45 + 1.9 * math.cos(angle), -y - 0.65,
                 27.15 + 1.39 * math.sin(angle))
                for angle in (i * math.tau / 16 for i in range(16))
            ]
            tube(ring, 0.60, closed=True)
            tube([(side * 4.3, -y - 0.65, 27.15), (side * (x + 0.13), -1.05, 27.15)], 0.68)
        tube([(-0.65, -y - 0.65, 27.2), (0, -y - 0.70, 27.6), (0.65, -y - 0.65, 27.2)], 0.59)


def solid_mesh():
    meshes = bpy.context.scene.objects[:]
    bpy.ops.object.select_all(action="SELECT")
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.join()
    obj = bpy.context.object
    obj.data.remesh_voxel_size = 0.15
    bpy.ops.object.voxel_remesh()
    bpy.ops.object.modifier_add(type="SMOOTH")
    obj.modifiers[-1].factor = 0.55
    obj.modifiers[-1].iterations = 3
    bpy.ops.object.modifier_apply(modifier=obj.modifiers[-1].name)
    modifier = obj.modifiers.new("Reduce planar triangles", "DECIMATE")
    modifier.ratio = 0.065
    bpy.ops.object.modifier_apply(modifier=modifier.name)

    mesh = bmesh.new()
    mesh.from_mesh(obj.data)
    if any(not edge.is_manifold for edge in mesh.edges):
        raise ValueError("Catalog mesh is not manifold")
    remaining = set(mesh.verts)
    shells = []
    while remaining:
        first = remaining.pop()
        shell = [first]
        pending = [first]
        while pending:
            for edge in pending.pop().link_edges:
                for vertex in edge.verts:
                    if vertex in remaining:
                        remaining.remove(vertex)
                        shell.append(vertex)
                        pending.append(vertex)
        shells.append(shell)
    shells.sort(key=len, reverse=True)
    # Voxel unions can enclose an air pocket between the frames and the face.
    # An inward shell bounds that pocket. Keep the exterior for solid printing.
    for shell in shells[1:]:
        faces = {face for vertex in shell for face in vertex.link_faces}
        volume = sum(
            face.verts[0].co.dot(face.verts[i].co.cross(face.verts[i + 1].co)) / 6
            for face in faces for i in range(1, len(face.verts) - 1)
        )
        if volume >= 0:
            raise ValueError(f"Catalog mesh has a disconnected outer shell ({volume:.3f} mm³)")
        bmesh.ops.delete(mesh, geom=shell, context="VERTS")
    bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
    height_offset = min(v.co.z for v in mesh.verts)
    for vertex in mesh.verts:
        vertex.co.z -= height_offset
    mesh.to_mesh(obj.data)
    mesh.free()
    return obj


def save_variant(variant_id):
    model = solid_mesh()
    bpy.ops.wm.stl_export(filepath=str(OUTPUT / f"{variant_id}.stl"), export_selected_objects=True)

    # Split the display mesh at the material boundary so the colour starts
    # at a level even seam. This keeps the STL geometry independent of colour.
    mesh = bmesh.new()
    mesh.from_mesh(model.data)
    seam = 4.8
    bmesh.ops.bisect_plane(
        mesh, geom=[*mesh.verts, *mesh.edges, *mesh.faces], dist=0.00001,
        plane_co=(0, 0, seam), plane_no=(0, 0, 1),
    )
    mesh.to_mesh(model.data)
    mesh.free()

    for name, color in (("Podstavec", (0.2, 0.2, 0.2, 1)), ("Figúrka", (0.74, 0.56, 0.39, 1))):
        material = bpy.data.materials.new(name)
        material.use_nodes = True
        material.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value = color
        model.data.materials.append(material)
    for face in model.data.polygons:
        face.use_smooth = True
        face.material_index = int(face.center.z >= seam)

    # STL is in millimetres. glTF uses metres.
    model.scale = (0.001,) * 3
    bpy.ops.export_scene.gltf(
        filepath=str(OUTPUT / f"{variant_id}.glb"), use_selection=True,
        export_format="GLB", export_yup=True, export_materials="EXPORT",
    )


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    catalog = []
    for key, name, hair, head, age in CHARACTERS:
        variants = []
        for hairstyle, label in enumerate(hair):
            for glasses in (False, True):
                bpy.ops.wm.read_factory_settings(use_empty=True)
                option = f"{key}-{hairstyle + 1}-{int(glasses)}"
                print(f"Building {option}", flush=True)
                portrait(key, head, age, hairstyle, glasses)
                save_variant(option)
                variants.append({"id": option, "hair": label, "glasses": glasses})
        catalog.append({"id": key, "name": name, "variants": variants})
    (OUTPUT / "catalog.json").write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n")


if __name__ == "__main__":
    main()
