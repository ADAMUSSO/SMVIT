"""Experimental local landmark/template fitting, not depth measurement.

MediaPipe estimates points in the browser. NumPy aligns three views and smoothly
deforms the template's visible face; skull, ears, neck and body remain from the template.
"""
from __future__ import annotations

import json
import math
import struct
import hashlib
from pathlib import Path

import numpy as np

ASSETS = Path(__file__).resolve().parent / "assets"


def validate_face(face: dict, pose: str, image_size: tuple[int, int], *, min_profile_yaw: float = 30) -> dict:
    if not isinstance(face, dict) or face.get("schema") != 1:
        raise ValueError("Chýbajú body tváre. Obnov stránku a skús záber znova.")
    if (face.get("width"), face.get("height")) != image_size:
        raise ValueError("Body tváre nepatria k veľkosti odoslaného obrázka.")
    try:
        points = np.asarray(face["points"], dtype=np.float64)
        matrix = np.asarray(face["matrix"], dtype=np.float64)
    except (KeyError, TypeError, ValueError):
        raise ValueError("Neplatné body tváre.") from None
    if points.shape not in ((468, 3), (478, 3)) or matrix.shape != (16,):
        raise ValueError("Neplatný počet bodov tváre.")
    if not np.isfinite(points).all() or not np.isfinite(matrix).all() or np.abs(points).max() > 3:
        raise ValueError("Body tváre obsahujú neplatné hodnoty.")
    bounds = points[:468, :2]
    if bounds.min() < 0.01 or bounds.max() > 0.99 or np.ptp(bounds[:, 1]) < .3 or np.ptp(bounds[:, 0]) < .12:
        raise ValueError("Daj celú tvár do záberu a priblíž sa ku kamere.")
    yaw = math.degrees(math.atan2(matrix[8], matrix[10]))
    if pose == "front" and abs(yaw) > 18:
        raise ValueError("Pozri sa priamo do kamery; hlavu zatiaľ neotáčaj.")
    if pose != "front" and not min_profile_yaw <= abs(yaw) <= 75:
        raise ValueError("Otoč hlavu približne o 45–60°, nie úplne bokom.")
    normalized_face(face)  # also rejects degenerate geometry
    return {"schema": 1, "width": image_size[0], "height": image_size[1],
            "points": points[:468].tolist(), "matrix": matrix.tolist(), "yaw": round(yaw, 2)}


def normalized_face(face: dict) -> np.ndarray:
    p = np.asarray(face["points"], dtype=np.float64)[:468].copy()
    if p.shape != (468, 3) or not np.isfinite(p).all():
        raise ValueError("Tvárová geometria je neplatná.")
    p *= [face["width"], -face["height"], -face["width"]]
    x = p[263] - p[33]
    x /= max(np.linalg.norm(x), 1e-12)
    y = p[10] - p[152]
    y -= np.dot(y, x) * x
    scale = np.linalg.norm(y)
    if scale < 10 or np.linalg.norm(np.cross(x, y / scale)) < .5:
        raise ValueError("Tvár sa nepodarilo priestorovo zarovnať. Skús záber znova.")
    y /= scale
    z = np.cross(x, y)
    return (p - (p[33] + p[263]) / 2) @ np.stack([x, y, z], axis=1) / scale


def vertex_normals(vertices, faces):
    tri = vertices[faces]
    normal = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    result = np.zeros_like(vertices)
    for i in range(3):
        np.add.at(result, faces[:, i], normal)
    result /= np.maximum(np.linalg.norm(result, axis=1, keepdims=True), 1e-15)
    return result


def write_glb(path: Path, vertices, faces, color: str = "#C4C4C4",
              *, generator: str = "Hravo experimental landmark-template-v1"):
    # Blender Z-up/-Y-front -> glTF Y-up/+Z-front, both right-handed, metres.
    positions = np.asarray(vertices[:, [0, 2, 1]] * [1, 1, -1], dtype="<f4")
    normals = np.asarray(vertex_normals(positions, faces), dtype="<f4")
    indices = np.asarray(faces, dtype="<u4")
    chunks = [positions.tobytes(), normals.tobytes(), indices.tobytes()]
    rgb = [int(color[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    views, offset = [], 0
    for data, target in zip(chunks, [34962, 34962, 34963]):
        views.append({"buffer": 0, "byteOffset": offset, "byteLength": len(data), "target": target})
        offset += len(data)
    document = {
        "asset": {"version": "2.0", "generator": generator},
        "scene": 0, "scenes": [{"nodes": [0]}], "nodes": [{"mesh": 0}],
        "buffers": [{"byteLength": offset}], "bufferViews": views,
        "accessors": [
            {"bufferView": 0, "componentType": 5126, "count": len(vertices), "type": "VEC3",
             "min": positions.min(0).tolist(), "max": positions.max(0).tolist()},
            {"bufferView": 1, "componentType": 5126, "count": len(vertices), "type": "VEC3"},
            {"bufferView": 2, "componentType": 5125, "count": int(indices.size), "type": "SCALAR"}],
        "materials": [{"pbrMetallicRoughness": {"baseColorFactor": rgb + [1], "metallicFactor": 0,
                                                  "roughnessFactor": .8}}],
        "meshes": [{"primitives": [{"attributes": {"POSITION": 0, "NORMAL": 1}, "indices": 2, "material": 0}]}],
    }
    encoded = json.dumps(document, separators=(",", ":")).encode()
    encoded += b" " * (-len(encoded) % 4)
    binary = b"".join(chunks)
    binary += b"\0" * (-len(binary) % 4)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(struct.pack("<4sII", b"glTF", 2, 12 + 8 + len(encoded) + 8 + len(binary)) +
                     struct.pack("<I4s", len(encoded), b"JSON") + encoded +
                     struct.pack("<I4s", len(binary), b"BIN\0") + binary)


def write_stl(path: Path, vertices, faces):
    # STL has no unit metadata: export millimetres for slicers.
    tri = vertices[faces] * 1000
    normals = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    normals /= np.maximum(np.linalg.norm(normals, axis=1, keepdims=True), 1e-15)
    records = np.zeros(len(faces), dtype=[("normal", "<f4", 3), ("vertices", "<f4", (3, 3)), ("attribute", "<u2")])
    records["normal"], records["vertices"] = normals, tri
    path.write_bytes(b"Hravo experimental photo estimate, millimetres".ljust(80, b"\0") +
                     struct.pack("<I", len(faces)) + records.tobytes())


def fit_template(observations: dict[str, dict], assets: Path = ASSETS):
    reference = json.loads((assets / "photo_template_landmarks.json").read_text())
    if reference.get("templateSha256") != hashlib.sha256((assets / "photo_template.npz").read_bytes()).hexdigest():
        raise ValueError("Template sa zmenil. Najprv treba obnoviť jeho kalibráciu.")
    camera = json.loads((assets / "photo_template.json").read_text())["camera"]
    with np.load(assets / "photo_template.npz", allow_pickle=False) as template:
        vertices, faces = template["vertices"].astype(np.float64), template["faces"].copy()
    ref = normalized_face(reference)
    views = np.array([normalized_face(observations[pose]) for pose in ("front", "left", "right")])
    # Front view carries most lateral evidence. Profiles contribute the learned depth estimate.
    fitted = np.empty_like(ref)
    fitted[:, :2] = np.average(views[:, :, :2], axis=0, weights=[1, .2, .2])
    fitted[:, 2] = np.average(views[:, :, 2], axis=0, weights=[1, .5, .5])
    reference_pixels = np.asarray(reference["points"])[:468]
    controls = np.column_stack([(reference_pixels[:, 0] - .5) * camera["orthoScale"],
                                np.zeros(468), camera["centerZ"] + (.5 - reference_pixels[:, 1]) * camera["orthoScale"]])
    normals = vertex_normals(vertices, faces)
    candidates = vertices[(normals[:, 1] < -.1) & (vertices[:, 2] > .024)]
    for point in controls:
        distance = np.sum((candidates[:, [0, 2]] - point[[0, 2]]) ** 2, axis=1)
        nearest = np.argpartition(distance, 3)[:3]
        point[1] = np.mean(candidates[nearest, 1])
    face_height = abs(controls[10, 2] - controls[152, 2])
    displacement = (fitted - ref)[:, [0, 2, 1]] * [1, -1, 1] * face_height
    length = np.linalg.norm(displacement, axis=1, keepdims=True)
    displacement *= np.minimum(1, .0012 / np.maximum(length, 1e-15))
    change = np.zeros_like(vertices)
    # Compact Gaussian interpolation, bounded to the template's visible face.
    for start in range(0, len(vertices), 1024):
        chunk = vertices[start:start + 1024]
        distance = np.sum((chunk[:, None, :] - controls[None, :, :]) ** 2, axis=2)
        weights = np.exp(-distance / (2 * .0014 ** 2))
        change[start:start + len(chunk)] = weights @ displacement / np.maximum(weights.sum(1, keepdims=True), 1e-15)
    def smooth(a):
        a = np.clip(a, 0, 1)
        return a * a * (3 - 2 * a)
    mask = smooth((-vertices[:, 1] - .003) / .004)
    mask *= smooth((vertices[:, 2] - (controls[152, 2] - .001)) / .002)
    mask *= smooth((controls[10, 2] + .003 - vertices[:, 2]) / .003)
    mask *= smooth((max(abs(controls[234, 0]), abs(controls[454, 0])) + .001 - abs(vertices[:, 0])) / .002)
    mask[vertices[:, 2] < .024] = 0  # preserve the template's body/neck region exactly
    change *= mask[:, None]
    old_tri = vertices[faces]
    old_normal = np.cross(old_tri[:, 1] - old_tri[:, 0], old_tri[:, 2] - old_tri[:, 0])
    scale = 1.0
    for _ in range(8):
        candidate = vertices + change * scale
        tri = candidate[faces]
        new_normal = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
        if np.all(np.einsum("ij,ij->i", old_normal, new_normal) > 0):
            break
        scale *= .5
    else:
        raise ValueError("Odhad príliš deformuje template. Skús nové neutrálne zábery.")
    report = {"method": "landmark-template-v1", "isEstimate": True, "viewsUsed": ["front", "left", "right"],
              "templateParts": ["back_of_head", "ears", "neck", "body"],
              "maxDisplacementMm": round(float(np.linalg.norm(change * scale, axis=1).max() * 1000), 4),
              "safetyScale": scale, "vertices": len(vertices), "triangles": len(faces)}
    return candidate, faces, report


def generate_photo_head(shots: dict[str, Path], out: Path, color: str):
    observations = {pose: json.loads(path.with_suffix(".face.json").read_text()) for pose, path in shots.items()}
    if observations["left"]["yaw"] * observations["right"]["yaw"] >= 0:
        raise ValueError("Oba bočné zábery sú z rovnakej strany. Treba ľavý aj pravý pohľad.")
    vertices, faces, report = fit_template(observations)
    write_glb(out, vertices, faces, color)
    write_stl(out.with_suffix(".stl"), vertices, faces)
    out.with_suffix(".json").write_text(json.dumps(report, indent=2) + "\n")
    return out
