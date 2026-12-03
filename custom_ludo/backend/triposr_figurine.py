"""Reconstruct a portrait locally and export a solid Hravo figurine."""
from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

import numpy as np
import trimesh
from PIL import Image, ImageDraw
from scipy.sparse import coo_matrix
from scipy.ndimage import gaussian_filter1d
from scipy.spatial import cKDTree
from shapely.geometry import Polygon

from photo_head import ASSETS, write_glb, write_stl
from scan_check import _detect, _gray, load_image


DEFAULT_HOME = Path(__file__).resolve().parents[2] / ".local-3d"
# Dimensions in millimetres, calibrated against photo_template.npz.
BODY_CUT = 19.5
HEAD_SEAT = 23.0
HEAD_CUT = 27.0
FIGURINE_HEIGHT = 50.5
HEAD_CUT_SLOPE = .42
UNDER_CHIN_TAPER = .22
HEAD_CUT_OFFSETS = (0, -.5, .5, -1, -1.5, -2)
HEAD_CUT_SLOPES = (HEAD_CUT_SLOPE, .30, .20, .10, 0)
NECK_SEGMENTS = 24
NECK_SAMPLES = 192
MESH_RESOLUTION = 448
MESH_RESOLUTIONS = (384, 448, 512, 576)


def crop_head(source: Path, target: Path, face: dict | None = None) -> None:
    image = load_image(source)
    if face is not None:
        points = np.asarray(face["points"], dtype=float)[:, :2] * image.size
        x, y = points.min(axis=0)
        width, height = np.ptp(points, axis=0)
    else:
        gray, scale = _gray(image)
        boxes = _detect(gray, "haarcascade_frontalface_default.xml")
        if not boxes:
            raise ValueError("Na fotke sa nenašla tvár. Použi ostrý záber spredu s celou hlavou.")
        x, y, width, height = (value / scale for value in max(boxes, key=lambda b: b[2] * b[3]))
    box = (
        max(0, round(x - .32 * width)),
        max(0, round(y - .62 * height)),
        min(image.width, round(x + 1.32 * width)),
        min(image.height, round(y + 1.24 * height)),
    )
    image = image.crop(box)
    # Keep the temples and ears, tapering the crop around the jaw and neck.
    left, top = box[:2]
    mask = Image.new("L", image.size, 255)
    draw = ImageDraw.Draw(mask)
    jaw = y + .72 * height - top
    bottom = image.height
    draw.polygon([(0, jaw), (0, bottom), (x + .16 * width - left, bottom)], fill=0)
    draw.polygon([(image.width, jaw), (image.width, bottom),
                  (x + .84 * width - left, bottom)], fill=0)
    image = Image.composite(image, Image.new("RGB", image.size, (128, 128, 128)), mask)
    image.thumbnail((768, 768))
    image.save(target)


def reconstruct(source: Path, work: Path, home: Path, use_landmarks: bool = False,
                *, resolution: int = MESH_RESOLUTION) -> Path:
    crop = work / "portrait.png"
    face = json.loads(source.with_suffix(".face.json").read_text()) if use_landmarks else None
    crop_head(source, crop, face)
    python = home / "venv" / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
    runner = home / "TripoSR/run.py"
    if not all(path.is_file() for path in (python, runner, home / "weights/model.ckpt")):
        raise ValueError("Chýba lokálna inštalácia TripoSR. Skontroluj TRIPOSR_HOME.")
    env = dict(os.environ, HF_HOME=str(home / "hf"), HF_HUB_OFFLINE="1",
               U2NET_HOME=str(home / "rembg"))
    if not (home / "rembg/u2net.onnx").is_file():
        raise ValueError("V TRIPOSR_HOME chýba lokálny model rembg/u2net.onnx.")
    subprocess.run(
        [str(python), str(runner), str(crop), "--pretrained-model-name-or-path",
         str(home / "weights"), "--device", "cuda:0", "--mc-resolution", str(resolution),
         "--model-save-format", "glb", "--output-dir", str(work)],
        check=True, timeout=180, env=env,
    )
    return work / "0/mesh.glb"


def open_cut(mesh: trimesh.Trimesh, height: float, normal, origin_y: float = 0):
    """Slice the solid and return its open mesh and ordered boundary indices."""
    surface = mesh.slice_plane([0, origin_y, height], normal, cap=False)
    if surface is None or not len(surface.faces):
        raise ValueError("Chýba plocha na spojenie hlavy s podstavcom.")
    surface.merge_vertices()
    surface.remove_unreferenced_vertices()
    counts = np.bincount(surface.edges_unique_inverse)
    edges = surface.edges_unique[counts == 1]
    neighbors = {}
    for a, b in edges:
        neighbors.setdefault(a, []).append(b)
        neighbors.setdefault(b, []).append(a)
    if not neighbors or any(len(pair) != 2 for pair in neighbors.values()):
        raise ValueError("Prierez pri krku netvorí súvislý obrys.")
    start = next(iter(neighbors))
    ring = [start]
    previous, current = start, neighbors[start][0]
    while current != start:
        ring.append(current)
        a, b = neighbors[current]
        previous, current = current, b if a == previous else a
    if len(ring) != len(neighbors):
        raise ValueError("Prierez krku má viac obrysov. Skús portrét bez prekážok pri krku.")
    ring = np.asarray(ring)
    x, y = surface.vertices[ring, :2].T
    if x @ np.roll(y, -1) - y @ np.roll(x, -1) < 0:
        ring = ring[::-1]
    return surface, ring


def ring_parameters(points: np.ndarray, center: np.ndarray):
    """Parameterize a contour by angle while preserving its original mesh edges."""
    offset = points[:, :2] - center
    angles = np.mod(np.arctan2(offset[:, 1], offset[:, 0]) / (2 * np.pi), 1)
    start = np.argmin(angles)
    order = np.roll(np.arange(len(points)), -start)
    progress = angles[order]
    if np.any(np.diff(progress) < -1e-8):
        raise ValueError("Prierez pri krku sa prekrýva.")
    return order, np.maximum.accumulate(progress)


def radial_slope(mesh, points, center, normal, origin, distance):
    """Estimate the surface tangent from the neighboring cross section."""
    section = mesh.section(normal, origin)
    if section is None or not section.discrete:
        return np.zeros(len(points))
    outline = max(section.discrete, key=len)[:, :2] - center
    offset = points[:, :2] - center
    angles = np.arctan2(offset[:, 1], offset[:, 0])
    outline_angles = np.arctan2(outline[:, 1], outline[:, 0])
    radii = np.interp(angles, outline_angles, np.linalg.norm(outline, axis=1), period=2 * np.pi)
    slope = np.clip((radii - np.linalg.norm(offset, axis=1)) / distance, -.55, 1.15)
    return gaussian_filter1d(slope, sigma=4, mode="wrap")


def stitch_rings(lower, lower_t, upper, upper_t):
    """Join two ordered rings with different vertex counts without T-junctions."""
    i = j = 0
    while i < len(lower) or j < len(upper):
        next_lower = lower_t[i + 1] if i + 1 < len(lower) else 1.
        next_upper = upper_t[j + 1] if j + 1 < len(upper) else 1.
        a, b = lower[i % len(lower)], upper[j % len(upper)]
        if i < len(lower) and (j == len(upper) or next_lower <= next_upper):
            i += 1
            yield a, lower[i % len(lower)], b
        else:
            j += 1
            yield a, upper[j % len(upper)], b


def head_cuts(head):
    """Try usable contours under the jaw in order of preference."""
    for slope in HEAD_CUT_SLOPES:
        normal = [0, -slope, 1]
        for offset in HEAD_CUT_OFFSETS:
            height = HEAD_CUT + offset
            section = head.section(normal, [0, 0, height])
            if section is None or len(section.discrete) != 1:
                continue
            try:
                surface, ring = open_cut(head, height, normal)
                xy = surface.vertices[ring, :2]
                center = (xy.min(axis=0) + xy.max(axis=0)) / 2
                ring_parameters(xy, center)
            except ValueError:
                continue
            if surface.vertices[ring, 2].min() > BODY_CUT + 1:
                yield surface, ring, center, height, normal


def build_transition(body, head, body_cut, head_cut_data) -> trimesh.Trimesh:
    lower, lower_ring = body_cut
    upper, upper_ring, head_center, head_cut, normal = head_cut_data
    lower_xy = lower.vertices[lower_ring, :2]
    center = (lower_xy.min(axis=0) + lower_xy.max(axis=0)) / 2
    # Keep the head centered over the existing base.
    shift = center - head_center
    upper.apply_translation([*shift, 0])

    lower_order, lower_t = ring_parameters(lower.vertices[lower_ring], center)
    upper_order, upper_t = ring_parameters(upper.vertices[upper_ring], center)
    lower_ring, upper_ring = lower_ring[lower_order], upper_ring[upper_order]
    samples = np.arange(NECK_SAMPLES) / NECK_SAMPLES
    angles = samples * (2 * np.pi)
    directions = np.column_stack([np.cos(angles), np.sin(angles)])

    def sample_radius(points, progress):
        return np.interp(samples, progress, np.linalg.norm(points[:, :2] - center, axis=1), period=1)

    bottom_radius = sample_radius(lower.vertices[lower_ring], lower_t)
    top_radius = sample_radius(upper.vertices[upper_ring], upper_t)
    bottom = center + directions * bottom_radius[:, None]
    top = center + directions * top_radius[:, None]
    span = head_cut - normal[1] * (top[:, 1] - shift[1]) - BODY_CUT
    if span.min() < 1:
        raise ValueError("Pod bradou nie je dostatok miesta na vytvorenie plynulého krku.")

    bottom_slope = radial_slope(body, bottom, center, [0, 0, 1], [0, 0, BODY_CUT - .7], -.7)
    top_slope = radial_slope(head, top - shift, head_center, normal, [0, 0, head_cut + .7], .7)

    offset = len(lower.vertices)
    vertices = [lower.vertices, upper.vertices]
    faces = [lower.faces, upper.faces + offset]
    previous, previous_t = lower_ring, lower_t
    next_index = offset + len(upper.vertices)
    for t in (np.arange(1, NECK_SEGMENTS) / NECK_SEGMENTS):
        # Quintic Hermite keeps the measured slope and eases curvature into
        # each cut. The lower rings continue the original body taper.
        s = t**3 * (10 + t * (-15 + 6*t))
        end = 1 - t
        radius = (1 - s)*bottom_radius + s*top_radius
        radius += span * (t * end**3 * (1 + 3*t) * bottom_slope
                          - end * t**3 * (1 + 3*end) * top_slope)
        # Reduce angular ripples in the generated neck, fading out at
        # the two exact boundary rings so no visible lip is introduced.
        softened = gaussian_filter1d(radius, sigma=3, mode="wrap")
        radius += 12 * t*t * end*end * (softened - radius)
        xy = center + directions * radius[:, None]
        vertices.append(np.column_stack([xy, BODY_CUT + t*span]))
        current = np.arange(next_index, next_index + NECK_SAMPLES)
        faces.append(np.asarray(list(stitch_rings(previous, previous_t, current, samples))))
        previous, previous_t = current, samples
        next_index += NECK_SAMPLES
    faces.append(np.asarray(list(stitch_rings(previous, previous_t, upper_ring + offset, upper_t))))
    return trimesh.Trimesh(np.vstack(vertices), np.vstack(faces), process=False)


def finish_head_surface(head: trimesh.Trimesh, contours: np.ndarray | None = None) -> None:
    """Smooth small ripples while limiting diffusion across sharp features."""
    original = head.vertices.copy()
    center_y = head.bounds[:, 1].mean()
    front = np.clip((center_y - original[:, 1]) / 5, 0, 1)
    jaw = np.clip((original[:, 2] - 25.5) / 4, 0, 1)
    face = front * jaw
    detail = np.zeros(len(original))
    if contours is not None and len(contours):
        distance = cKDTree(contours).query(original)[0]
        detail = np.exp(-(distance / .95) ** 2)
    strength = (.48 - .13 * face - .28 * detail)[:, None]
    limit = (.57 - .29 * face - .20 * detail)[:, None]

    # Adjacent cheek vertices can average freely. Across the edges of the
    # lips, nostrils or eyelids their normal directions disagree.
    edges = head.edges_unique
    a, b = edges.T
    normals = head.vertex_normals
    angle = 1 - np.clip(np.einsum("ij,ij->i", normals[a], normals[b]), -1, 1)
    protection = (face[a] + face[b]) * .5
    weight = .06 + .94 * np.exp(-angle * (1 + 8 * protection))
    rows, cols = np.r_[a, b], np.r_[b, a]
    values = np.tile(weight, 2)
    total = np.bincount(rows, weights=values, minlength=len(original))
    operator = coo_matrix((values / total[rows], (rows, cols)),
                          shape=(len(original), len(original))).tocsr()
    vertices = original.copy()
    for _ in range(76):
        vertices += strength * (operator @ vertices - vertices)
    displacement = vertices - original
    length = np.linalg.norm(displacement, axis=1, keepdims=True)
    head.vertices = original + displacement * np.minimum(1, limit / np.maximum(length, 1e-8))


def validate_solid(mesh: trimesh.Trimesh) -> None:
    if not mesh.is_volume or mesh.body_count != 1:
        raise ValueError("Hlava a telo nevytvorili jeden tlačiteľný diel. Skús inú fotku.")


def refine_neck_outline(head: trimesh.Trimesh, chin_height: float | None = None) -> None:
    """Reduce excess geometry at the sides and safely below the chin."""
    section = head.section([0, 0, 1], [0, 0, HEAD_CUT])
    if section is None or not section.discrete:
        return
    outline = max(section.discrete, key=len)[:, :2]
    center = (outline.max(axis=0) + outline.min(axis=0)) / 2
    vertices = head.vertices.copy()
    offset = vertices[:, :2] - center
    # Fade out toward the ears. On the front, apply the correction only
    # below the chin measured in the portrait.
    def ease(value):
        value = np.clip(value, 0, 1)
        return value**2 * (3 - 2*value)

    height = np.clip((30.5 - vertices[:, 2]) / 5, 0, 1)
    side = ease((offset[:, 1] + 4) / 3)
    correction = .12 * side
    if chin_height is not None:
        below_chin = ease((chin_height - .65 - vertices[:, 2]) / 2.4)
        correction += UNDER_CHIN_TAPER * (1 - side) * below_chin
    vertices[:, :2] = center + offset * (1 - (ease(height) * correction)[:, None])
    head.vertices = vertices


def prepare_stl_mesh(mesh: trimesh.Trimesh) -> trimesh.Trimesh:
    """Collapse and remove faces that degenerate at binary STL precision."""
    vertices = mesh.vertices.astype(np.float32)
    printable = trimesh.Trimesh(vertices, mesh.faces, process=True)
    printable.update_faces(printable.nondegenerate_faces(height=1e-9))
    printable.remove_unreferenced_vertices()
    validate_solid(printable)
    return printable


def validate_neck_layers(mesh: trimesh.Trimesh) -> None:
    """Check that the lower neck has a single usable contour at FDM scale."""
    elevations = np.arange(BODY_CUT + .1, HEAD_SEAT + 2, .2)
    sections = mesh.section_multiplane([0, 0, 0], [0, 0, 1], elevations)
    for section in sections:
        loops = [] if section is None else section.discrete
        if len(loops) != 1 or not Polygon(loops[0]).is_valid:
            raise ValueError("Krk má neplatný prierez pre tlač. Skús iný čelný portrét.")


def join_surfaces(body, head) -> trimesh.Trimesh:
    body_cut = open_cut(body, BODY_CUT, [0, 0, -1])
    failure = None
    for candidate in head_cuts(head):
        try:
            joined = build_transition(body, head, body_cut, candidate)
            joined.apply_translation([0, 0, -joined.bounds[0, 2]])
            printable = prepare_stl_mesh(joined)
            validate_neck_layers(printable)
            return printable
        except ValueError as exc:
            failure = exc
    raise ValueError("Pod sánkou sa nenašiel vhodný spoj pre tlač. Skús iný čelný portrét.") from failure


def assemble(head_path: Path, views: dict[str, Path] | None = None) -> trimesh.Trimesh:
    raw_head = trimesh.load_scene(head_path).to_mesh()
    shells = [part for part in raw_head.split(only_watertight=False)
              if len(part.faces) >= 4 and part.is_volume]
    if not shells:
        raise ValueError("Model nevytvoril uzavretú hlavu. Skús inú fotku.")
    head = max(shells, key=lambda part: part.volume)
    # TripoSR uses Z up. Rotate the portrait towards the template's -Y front.
    head.apply_transform(trimesh.transformations.rotation_matrix(-np.pi / 2, [0, 0, 1]))
    trimesh.smoothing.filter_taubin(head, iterations=10)
    bottom = head.bounds[0, 2] + .035 * head.extents[2]
    head.apply_translation([0, 0, -bottom])
    head.apply_scale((FIGURINE_HEIGHT - HEAD_SEAT) / head.bounds[1, 2])
    head.apply_translation([0, 0, HEAD_SEAT])
    contours = None
    chin_height = None
    if views is not None:
        from portrait_views import refine_face
        contours, chin_height = refine_face(head, views, head_path.with_name("input.png"))
    finish_head_surface(head, contours)
    # Diffusion moves the tip of the crown slightly. Preserve the output height.
    lift = FIGURINE_HEIGHT - head.bounds[1, 2]
    head.apply_translation([0, 0, lift])
    refine_neck_outline(head, None if chin_height is None else chin_height + lift)

    with np.load(ASSETS / "photo_template.npz", allow_pickle=False) as data:
        body = trimesh.Trimesh(data["vertices"].astype(float) * 1000, data["faces"])
    return join_surfaces(body, head)


def generate_figurine(source: Path, out: Path, home: Path, color: str = "#C4C4C4",
                      head_out: Path | None = None, *, views: dict[str, Path] | None = None,
                      resolution: int = MESH_RESOLUTION) -> Path:
    source, out, home = source.resolve(), out.resolve(), home.resolve()
    out.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(prefix="triposr-", dir=out.parent) as directory:
        work = Path(directory)
        head = reconstruct(source, work, home, use_landmarks=views is not None, resolution=resolution)
        mesh = assemble(head, views)
        vertices = mesh.vertices / 1000  # Existing exporters consume metres.
        glb, stl = work / "figurine.glb", work / "figurine.stl"
        write_glb(glb, vertices, mesh.faces, color, generator="Hravo TripoSR")
        write_stl(stl, vertices, mesh.faces)
        exported = trimesh.load_mesh(stl)
        validate_solid(exported)
        validate_neck_layers(exported)
        if head_out is not None:
            head.replace(head_out)
        stl.replace(out.with_suffix(".stl"))
        glb.replace(out)
    return out


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("portrait", type=Path)
    parser.add_argument("output", type=Path, help="Output .glb path; a sibling .stl is also written.")
    parser.add_argument("--home", type=Path, default=Path(os.environ.get("TRIPOSR_HOME", DEFAULT_HOME)))
    parser.add_argument("--head", type=Path, help="Optional path for the raw reconstructed head GLB.")
    parser.add_argument("--left", type=Path)
    parser.add_argument("--right", type=Path)
    parser.add_argument("--resolution", type=int, choices=MESH_RESOLUTIONS,
                        default=MESH_RESOLUTION, help="Sampling grid per axis.")
    args = parser.parse_args()
    if args.output.suffix.lower() != ".glb":
        parser.error("output must end in .glb")
    if bool(args.left) != bool(args.right):
        parser.error("--left and --right must be supplied together")
    views = {"front": args.portrait, "left": args.left, "right": args.right} if args.left else None
    try:
        print(generate_figurine(args.portrait, args.output, args.home, head_out=args.head,
                                views=views, resolution=args.resolution))
    except (ValueError, OSError, subprocess.SubprocessError) as exc:
        sys.exit(str(exc))


if __name__ == "__main__":
    main()
