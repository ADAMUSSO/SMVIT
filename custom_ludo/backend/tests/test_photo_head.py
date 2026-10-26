"""Numerical/local pipeline tests. Synthetic points do not establish portrait likeness."""
import copy
import io
import json
import math
import struct
from pathlib import Path

import numpy as np
import pytest
from PIL import Image

from app import create_app
from db import get_db
from generator import Worker
from photo_head import ASSETS, fit_template, normalized_face, validate_face, write_glb, write_stl


def observation(pose="front", changed=False):
    face = json.loads((ASSETS / "photo_template_landmarks.json").read_text())
    angle = math.radians({"front": 0, "left": -50, "right": 50}[pose])
    face["matrix"][8], face["matrix"][10] = math.sin(angle), math.cos(angle)
    face["yaw"] = math.degrees(angle)
    if changed:
        points = np.array(face["points"])
        influence = np.exp(-np.sum((points[:, :2] - points[1, :2]) ** 2, axis=1) / (2 * .07 ** 2))
        points[:, 2] -= influence * .02
        face["points"] = points.tolist()
    return face


def image():
    buffer = io.BytesIO()
    Image.open(ASSETS / "photo_template_front.png").convert("RGB").save(buffer, "JPEG")
    buffer.seek(0)
    return buffer


@pytest.fixture
def client(tmp_path):
    app = create_app({"DATA_DIR": tmp_path, "START_WORKER": False, "GENERATOR": "landmark",
                      "APP_CLIP_INVOCATION_URL": "", "REMOVE_BACKGROUND": False,
                      "BLUR_MIN": 0, "BRIGHTNESS_MIN": 0, "BRIGHTNESS_MAX": 255, "TESTING": True})
    with app.test_client() as client:
        yield client


def token(client, design=None):
    if design is None:
        design = client.post("/api/designs").json["designId"]
    return design, client.post(f"/api/designs/{design}/players/1/scan-token", json={"name": "Foto test"}).json["token"]


def upload(client, token, pose, face=None):
    return client.post(f"/api/scan/{token}/shot/{pose}", data={
        "image": (image(), "portrait.jpg"), "face": json.dumps(face or observation(pose))})


def test_observation_validation_and_pose():
    for pose in ("front", "left", "right"):
        validated = validate_face(observation(pose), pose, (768, 768))
        assert len(validated["points"]) == 468
    with pytest.raises(ValueError, match="priamo"):
        validate_face(observation("left"), "front", (768, 768))
    with pytest.raises(ValueError, match="veľkosti"):
        validate_face(observation(), "front", (1280, 720))
    malformed = observation()
    malformed["points"][0][0] = float("nan")
    with pytest.raises(ValueError):
        validate_face(malformed, "front", (768, 768))


def test_normalization_is_invariant_to_rigid_rotation():
    face = observation()
    expected = normalized_face(face)
    moved = copy.deepcopy(face)
    p = np.array(moved["points"])[:468] * [768, -768, -768]
    angle = .6
    rotation = np.array([[math.cos(angle), 0, math.sin(angle)], [0, 1, 0], [-math.sin(angle), 0, math.cos(angle)]])
    p = p @ rotation.T + [10, 20, 30]
    moved["points"] = (p / [768, -768, -768]).tolist()
    assert np.allclose(expected, normalized_face(moved), atol=1e-12)


def test_reference_fit_is_identity_and_template_is_closed():
    vertices, faces, report = fit_template({pose: observation(pose) for pose in ("front", "left", "right")})
    with np.load(ASSETS / "photo_template.npz") as source:
        assert np.allclose(vertices, source["vertices"], atol=1e-12)
    assert report["maxDisplacementMm"] == 0
    edges = np.sort(np.concatenate([faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]]), axis=1)
    _, degree = np.unique(edges, axis=0, return_counts=True)
    assert np.all(degree == 2)


def test_measured_change_affects_face_but_preserves_body_and_back():
    vertices, faces, report = fit_template({pose: observation(pose, changed=True) for pose in ("front", "left", "right")})
    with np.load(ASSETS / "photo_template.npz") as source:
        original = source["vertices"]
        untouched = (original[:, 2] < .024) | (original[:, 1] >= 0)
        assert np.array_equal(vertices[untouched], original[untouched])
    assert .01 < report["maxDisplacementMm"] <= 1.2
    assert np.isfinite(vertices).all()
    old = original[faces]
    new = vertices[faces]
    assert np.all(np.einsum("ij,ij->i", np.cross(old[:, 1] - old[:, 0], old[:, 2] - old[:, 0]),
                           np.cross(new[:, 1] - new[:, 0], new[:, 2] - new[:, 0])) > 0)


def test_glb_is_binary_geometry_and_stl_is_in_millimetres(tmp_path):
    with np.load(ASSETS / "photo_template.npz") as source:
        v, f = source["vertices"], source["faces"]
    glb, stl = tmp_path / "test.glb", tmp_path / "test.stl"
    write_glb(glb, v, f)
    write_stl(stl, v, f)
    data = glb.read_bytes()
    assert struct.unpack("<4sII", data[:12]) == (b"glTF", 2, len(data))
    length = struct.unpack("<I", data[12:16])[0]
    model = json.loads(data[20:20 + length])
    assert model["accessors"][0]["count"] == len(v)
    assert model["accessors"][0]["max"][1] == pytest.approx(float(v[:, 2].max()))
    assert model["accessors"][2]["count"] == f.size
    data = stl.read_bytes()
    assert len(data) == 84 + 50 * len(f)
    triangles = np.frombuffer(data, offset=84, dtype=[("normal", "<f4", 3), ("v", "<f4", (3, 3)), ("attr", "<u2")])
    assert triangles["v"][:, :, 2].max() == pytest.approx(float(v[:, 2].max()) * 1000)


def test_three_views_generate_real_preview_and_stl(client):
    design, scan = token(client)
    for pose in ("front", "left", "right"):
        assert upload(client, scan, pose, observation(pose, changed=True)).json["ok"] is True
    assert client.post(f"/api/scan/{scan}/finish").status_code == 200
    assert Worker(client.application).process_next()
    status = client.get(f"/api/designs/{design}/players/1/status").json
    assert (status["status"], status["modelKind"]) == ("done", "landmark")
    with client.get(status["modelUrl"]) as model:
        assert model.data[:4] == b"glTF"
    with client.get(status["stlUrl"]) as model:
        assert model.status_code == 200 and len(model.data) > 1000


def test_later_token_cannot_replace_inputs_of_queued_job(client):
    design, scan = token(client)
    for pose in ("front", "left", "right"):
        assert upload(client, scan, pose).json["ok"]
    assert client.post(f"/api/scan/{scan}/finish").status_code == 200
    _, newer = token(client, design)
    assert upload(client, newer, "front", observation(changed=True)).json["ok"]
    assert Worker(client.application).process_next()
    with client.application.app_context():
        path = Path(get_db().execute("SELECT model_path FROM players").fetchone()[0])
    assert json.loads(path.with_suffix(".json").read_text())["maxDisplacementMm"] == 0


def test_same_side_profiles_are_rejected(client):
    _, scan = token(client)
    for pose in ("front", "left", "right"):
        assert upload(client, scan, pose, observation("front" if pose == "front" else "left")).json["ok"]
    result = client.post(f"/api/scan/{scan}/finish")
    assert result.status_code == 400 and "rovnakej strany" in result.json["error"]


def test_missing_or_invalid_landmarks_never_queue_a_model(client):
    _, scan = token(client)
    assert client.post(f"/api/scan/{scan}/shot/front", data={"image": (image(), "face.jpg")}).status_code == 400
    invalid = observation()
    invalid["points"] = []
    assert upload(client, scan, "front", invalid).status_code == 400
    assert client.post(f"/api/scan/{scan}/finish").status_code == 400
    assert not Worker(client.application).process_next()


def test_worker_failure_never_publishes_a_missing_model(client):
    design, scan = token(client)
    for pose in ("front", "left", "right"):
        assert upload(client, scan, pose).json["ok"]
    assert client.post(f"/api/scan/{scan}/finish").status_code == 200
    with client.application.app_context():
        path = Path(get_db().execute("SELECT prepared_path FROM shots WHERE pose = 'front'").fetchone()[0])
    path.with_suffix(".face.json").unlink()
    assert Worker(client.application).process_next()
    status = client.get(f"/api/designs/{design}/players/1/status").json
    assert status["status"] == "error" and status["modelUrl"] is None
    assert "/tmp" not in status["error"]
    assert client.get(f"/api/designs/{design}/players/1/model").status_code == 404


def test_changed_template_requires_new_calibration(tmp_path):
    for name in ("photo_template.npz", "photo_template.json"):
        (tmp_path / name).write_bytes((ASSETS / name).read_bytes())
    reference = observation()
    reference["templateSha256"] = "stale"
    (tmp_path / "photo_template_landmarks.json").write_text(json.dumps(reference))
    with pytest.raises(ValueError, match="kalibráciu"):
        fit_template({p: observation(p) for p in ("front", "left", "right")}, tmp_path)
