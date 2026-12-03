"""Use image-space facial landmarks from three views to refine a TripoSR head."""
from __future__ import annotations

import json
from pathlib import Path

import cv2
import numpy as np
from scipy.spatial import cKDTree

from scan_check import load_image


def observation(face):
    """Weak-perspective camera inferred from the landmark model's local frame."""
    points = np.asarray(face["points"], dtype=float)[:468] * [face["width"], -face["height"], -face["width"]]
    center = (points[33] + points[263]) / 2
    right = points[263] - points[33]
    right /= np.linalg.norm(right)
    up = points[10] - points[152]
    up -= (up @ right) * right
    scale = np.linalg.norm(up)
    up /= scale
    axes = np.stack([right, up, np.cross(right, up)], axis=1)
    pixels = (points[:, :2] - center[:2]) / scale
    return (points - center) @ axes / scale, axes[:2], pixels


def triangulate(observations):
    """Fit 3D points to all three image projections, regularized by the front."""
    front, _, _ = observations[0]
    cameras = np.vstack([camera for _, camera, _ in observations])
    pixels = np.column_stack([pixel for _, _, pixel in observations])
    # Downweight the far cheek and the points that disagree across views.
    yaw = np.repeat(cameras[[0, 2, 4], 2], 2)
    visibility = np.clip(1 - 2 * front[:, :1] * yaw, .35, 1)
    weights = visibility.copy()
    estimate = front
    prior = np.diag([.09, .09, .20])
    for _ in range(4):
        error = np.abs(estimate @ cameras.T - pixels)
        weights = visibility * np.minimum(1, .035 / np.maximum(error, 1e-8))
        normal = np.einsum("ni,ij,ik->njk", weights, cameras, cameras) + prior
        rhs = (weights * pixels) @ cameras + front @ prior
        estimate = np.linalg.solve(normal, rhs[..., None])[..., 0]
    return estimate


def image_registration(source: Path, model_input: Path) -> tuple[np.ndarray, np.ndarray]:
    """Map original photo pixels to the exact image TripoSR used after cropping."""
    image = load_image(source)
    image.thumbnail((1280, 1280))
    gray = cv2.cvtColor(np.asarray(image), cv2.COLOR_RGB2GRAY)
    prepared = cv2.imread(str(model_input), cv2.IMREAD_COLOR)
    if prepared is None:
        raise ValueError("Chýba pripravený čelný portrét z lokálneho generátora.")
    detector = cv2.SIFT_create(nfeatures=2000)
    left, a = detector.detectAndCompute(gray, None)
    right, b = detector.detectAndCompute(cv2.cvtColor(prepared, cv2.COLOR_BGR2GRAY), None)
    pairs = cv2.BFMatcher().knnMatch(a, b, k=2) if a is not None and b is not None and len(b) >= 2 else []
    good = [match for match, other in pairs if match.distance < .72 * other.distance]
    if len(good) < 8:
        raise ValueError("Čelný portrét sa nepodarilo zarovnať. Skús ostrejšiu fotku bez filtrov.")
    x = np.float32([left[match.queryIdx].pt for match in good])
    y = np.float32([right[match.trainIdx].pt for match in good])
    transform, inliers = cv2.estimateAffinePartial2D(x, y, ransacReprojThreshold=2.5)
    if transform is None or inliers is None or inliers.sum() < 8:
        raise ValueError("Čelný portrét sa nepodarilo spoľahlivo zarovnať.")
    mask = (np.max(np.abs(prepared.astype(np.int16) - 127), axis=2) > 10).astype(np.uint8)
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    count, _, stats, _ = cv2.connectedComponentsWithStats(mask)
    if count < 2:
        raise ValueError("Na čelnom portréte sa nepodarilo oddeliť hlavu od pozadia.")
    bounds = stats[1 + np.argmax(stats[1:, cv2.CC_STAT_AREA]), :4]
    return transform @ np.diag([image.width, image.height, 1]), bounds


def refine_face(head, shots: dict[str, Path], model_input: Path) -> tuple[np.ndarray, float | None]:
    faces = [json.loads(shots[pose].with_suffix(".face.json").read_text()) for pose in ("front", "left", "right")]
    observations = [observation(face) for face in faces]
    front, camera, _ = observations[0]
    profile_axes = [item[1][0, 2] for item in observations[1:]]
    if profile_axes[0] * profile_axes[1] > -.12:
        raise ValueError("Na spresnenie hĺbky treba jasne viditeľný záber z každej strany.")
    improved = triangulate(observations)
    if np.max(np.abs(improved - front)) > .45:
        raise ValueError("Zábery sa nezhodujú. Skús rovnaký výraz aj vzdialenosť na všetkých fotkách.")

    transform, foreground = image_registration(shots["front"], model_input)
    points = np.asarray(faces[0]["points"], dtype=float)[:, :2]
    pixels = np.column_stack([points, np.ones(len(points))]) @ transform.T
    image_min, image_size = foreground[:2], foreground[2:]
    xy = (pixels - image_min) / image_size
    low, high = head.bounds[:, [0, 2]]
    controls = low + xy * (high - low)
    controls[:, 1] = high[1] - xy[:, 1] * (high[1] - low[1])
    face_height = np.linalg.norm(controls[10] - controls[152])
    if not 8 <= face_height <= 27:
        raise ValueError("Tvár nesedí na rekonštruovanú hlavu. Zopakuj čelný záber.")

    # Transfer profile-derived displacement to the visible surface only.
    # The limit prevents changes to the mouth or jaw caused by expression drift.
    front_axis = np.cross(camera[0], camera[1])
    depth = np.clip((improved - front) @ front_axis * face_height, -.85, .85)
    vertices = head.vertices.copy()
    candidates = np.flatnonzero((head.vertex_normals[:, 1] < -.25) & (vertices[:, 2] > 26))
    if not len(candidates):
        raise ValueError("Na rekonštrukcii sa nepodarilo nájsť prednú časť tváre.")
    tree = cKDTree(vertices[candidates][:, [0, 2]])
    distances, index = tree.query(controls)
    valid = distances < 1
    if valid.sum() < 340:
        raise ValueError("Fotka a povrch tváre sa nezhodujú. Skús lepšie osvetlený portrét.")
    anchors = vertices[candidates[index[valid]]]
    field = cKDTree(anchors)
    selected = np.flatnonzero((vertices[:, 2] > 26) & (head.vertex_normals[:, 1] < -.05))
    distance, nearest = field.query(vertices[selected], k=12)
    weight = np.exp(-(distance / 1.15) ** 2)
    delta = (weight * depth[valid][nearest]).sum(axis=1) / np.maximum(weight.sum(axis=1), .75)
    front_weight = np.clip((-head.vertex_normals[selected, 1] - .05) / .30, 0, 1)
    jaw_weight = np.clip((vertices[selected, 2] - 26) / 2, 0, 1)
    vertices[selected, 1] -= delta * front_weight * jaw_weight
    head.vertices = vertices
    # Eyelid, lip and nostril contours mark the relief we want to retain.
    contour_ids = [33, 160, 159, 158, 133, 153, 145, 144,
                   362, 385, 386, 387, 263, 373, 374, 380,
                   61, 40, 37, 0, 267, 270, 291, 321, 314, 17, 84, 91,
                   1, 2, 98, 97, 326, 327]
    contour = np.intersect1d(np.flatnonzero(valid), contour_ids)
    chin_height = float(controls[152, 1]) if valid[152] else None
    return vertices[candidates[index[contour]]], chin_height
