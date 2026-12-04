"""Testy celého toku: návrh → QR token → 3 zábery → generovanie → objednávka.

Spustenie:  cd backend && python -m pytest -q
"""

import io
import json
import sys
import time
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

import numpy as np
import pytest
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app import create_app  # noqa: E402
from db import get_db  # noqa: E402


def jpeg(brightness=128, noise=60, seed=0):
    rng = np.random.default_rng(seed)
    arr = np.clip(rng.normal(brightness, noise, (720, 540, 3)), 0, 255).astype(np.uint8)
    buf = io.BytesIO()
    Image.fromarray(arr).save(buf, "JPEG", quality=90)
    buf.seek(0)
    return buf


@pytest.fixture()
def client(tmp_path):
    app = create_app({
        "DATA_DIR": tmp_path,
        "SCAN_CHECKS": "basic",
        "REMOVE_BACKGROUND": False,
        "GENERATOR": "mock",
        "MOCK_SECONDS": 0.3,
        "TESTING": True,
        "APP_CLIP_INVOCATION_URL": "",
    })
    with app.test_client() as c:
        yield c
    app.extensions["generator_worker"].stop_event.set()


def new_token(client, local_id=1):
    design = client.post("/api/designs").get_json()["designId"]
    res = client.post(f"/api/designs/{design}/players/{local_id}/scan-token",
                      json={"name": "Dedo Jozef", "color": "#117F48"})
    assert res.status_code == 201
    return design, res.get_json()


def upload(client, token, pose, img):
    return client.post(f"/api/scan/{token}/shot/{pose}", data={"image": (img, f"{pose}.jpg")},
                       content_type="multipart/form-data")


def test_health(client):
    body = client.get("/api/health").get_json()
    assert body["ok"] is True and body["generator"] == "mock"


def test_legacy_database_is_renamed(tmp_path):
    (tmp_path / "hlavicky.db").write_bytes(b"")
    app = create_app({"DATA_DIR": tmp_path, "START_WORKER": False, "TESTING": True, "APP_CLIP_INVOCATION_URL": ""})
    assert app.config["DB_PATH"] == tmp_path / "hravo.db"
    assert (tmp_path / "hravo.db").exists() and not (tmp_path / "hlavicky.db").exists()


def test_frontend_is_served(client):
    assert client.get("/").status_code == 200
    assert client.get("/sken.html").status_code == 200
    r = client.get("/scan/abc")
    assert r.status_code == 302 and "sken.html?token=abc" in r.headers["Location"]


def test_token_info_and_url(client):
    design, tok = new_token(client)
    assert "/sken.html?token=" in tok["url"] and "localhost" not in tok["url"]
    info = client.get(f"/api/scan/{tok['token']}").get_json()
    assert info == {"playerId": 1, "name": "Dedo Jozef", "color": "#117F48",
                    "expiresAt": tok["expiresAt"], "posesDone": [], "submitted": False, "reconstruction": "mock",
                    "scanner": {"available": False, "url": None}}


def test_app_clip_handoff_preserves_player_token_and_app_identifier(client):
    client.application.config.update(
        APP_CLIP_INVOCATION_URL="https://appclip.apple.com/id?p=123456789&token=old",
        PUBLIC_BASE_URL="https://hravo.example",
    )
    _, tok = new_token(client)
    assert tok["url"].startswith("https://hravo.example/sken.html?token=")
    scanner = client.get(f"/api/scan/{tok['token']}").get_json()["scanner"]
    url = urlsplit(scanner["url"])
    assert scanner["available"] is True
    assert url.scheme == "https" and url.netloc == "appclip.apple.com"
    assert parse_qs(url.query) == {
        "p": ["123456789"], "token": [tok["token"]],
        "apiBaseUrl": ["https://hravo.example/api"],
        "returnUrl": [tok["url"]],
    }


@pytest.mark.parametrize("url", ["http://example.com", "javascript:alert(1)",
                                     "https://user:password@example.com", "https://example.com/#token",
                                     "https://example.com:invalid", "https:///missing-host"])
def test_unsafe_app_clip_configuration_is_rejected(tmp_path, url):
    with pytest.raises(ValueError, match="APP_CLIP_INVOCATION_URL"):
        create_app({"DATA_DIR": tmp_path, "APP_CLIP_INVOCATION_URL": url, "START_WORKER": False})


def test_bad_shots_are_rejected(client):
    _, tok = new_token(client)
    dark = upload(client, tok["token"], "front", jpeg(brightness=20, noise=5)).get_json()
    assert dark["ok"] is False and "tmavý" in dark["reason"]
    blurry = upload(client, tok["token"], "front", jpeg(brightness=128, noise=0)).get_json()
    assert blurry["ok"] is False and "rozmazaný" in blurry["reason"]


def test_full_scan_flow(client):
    design, tok = new_token(client)
    t = tok["token"]

    # dokončiť bez záberov nejde
    assert client.post(f"/api/scan/{t}/finish").status_code == 400

    for i, pose in enumerate(("front", "left", "right")):
        res = upload(client, t, pose, jpeg(seed=i)).get_json()
        assert res["ok"] is True, res

    assert client.post(f"/api/scan/{t}/finish").get_json()["status"] == "generating"
    # odoslaný sken sa už nedá meniť
    assert upload(client, t, "front", jpeg()).status_code == 409

    status = None
    for _ in range(50):
        status = client.get(f"/api/designs/{design}/players/1/status").get_json()
        if status["status"] == "done":
            break
        time.sleep(0.1)
    assert status["status"] == "done" and status["progress"] == 100


def test_player_rename_reaches_phone(client):
    design, tok = new_token(client)
    assert client.put(f"/api/designs/{design}/players/1", json={"name": "Babka", "color": "#7B3FD0"}).status_code == 200
    info = client.get(f"/api/scan/{tok['token']}").get_json()
    assert info["name"] == "Babka" and info["color"] == "#7B3FD0"
    # neznámy hráč → 200 „čaká na sken“, nie 404
    unknown = client.get(f"/api/designs/{design}/players/7/status").get_json()
    assert unknown["status"] == "waiting" and unknown["known"] is False


def test_retry_only_after_error(client):
    design, tok = new_token(client)
    assert client.post(f"/api/designs/{design}/players/1/retry").status_code == 409


def test_order(client):
    design, _ = new_token(client)
    bad = client.post("/api/orders", json={"contact": {"email": "x"}})
    assert bad.status_code == 400
    ok = client.post("/api/orders", json={
        "designId": design,
        "contact": {"email": "jana@example.sk"},
        "delivery": {"name": "Jana", "street": "Hlavná 1", "city": "Bratislava", "zip": "81101"},
        "design": {"version": 1}, "test": True,
    })
    assert ok.status_code == 201 and ok.get_json()["orderId"].startswith("HL-")
    assert ok.get_json()["pricing"] == {
        "currency": "EUR", "modelingCents": 500, "setCents": 4995,
        "shippingCents": 490, "totalCents": 5485,
    }


@pytest.mark.parametrize("count", [4, 8])
def test_catalog_order_without_scanning(client, count):
    assets = "/assets/catalog/"
    catalog = client.get(assets + "catalog.json").get_json()
    variant = catalog[0]["variants"][1]["id"]
    for extension in ("glb", "stl"):
        assert client.get(f"{assets}{variant}.{extension}").status_code == 200
    players = [
        {"id": index + 1, "name": f"Hráč {index + 1}", "color": "#2B56E0", "catalogId": variant}
        for index in range(count)
    ]
    design = client.post("/api/designs").get_json()["designId"]
    payload = {
        "designId": design,
        "contact": {"email": "jana@example.sk"},
        "delivery": {"name": "Jana", "street": "Hlavná 1", "city": "Bratislava", "zip": "81101", "method": "pickup"},
        "design": {"version": 1, "figureMode": "catalog", "players": players},
        "pricing": {"totalCents": 1},
        "test": True,
    }

    for bad_id in (None, "unknown", ["boy-1-1"]):
        players[0]["catalogId"] = bad_id
        assert client.post("/api/orders", json=payload).status_code == 400
    players[0]["catalogId"] = variant

    response = client.post("/api/orders", json=payload)
    assert response.status_code == 201
    expected_price = {
        "currency": "EUR", "modelingCents": 0, "setCents": 4495 + (count - 4) * 125,
        "shippingCents": 290, "totalCents": 4785 + (count - 4) * 125,
    }
    assert response.get_json()["pricing"] == expected_price
    with client.application.app_context():
        db = get_db()
        stored = db.execute(
            "SELECT payload FROM orders WHERE id = ?", (response.get_json()["orderId"],)
        ).fetchone()
        saved = json.loads(stored["payload"])
        assert saved["design"] == payload["design"]
        assert saved["pricing"] == expected_price
        assert db.execute("SELECT COUNT(*) FROM scan_tokens").fetchone()[0] == 0


def test_expired_and_unknown_token(client):
    assert client.get("/api/scan/neexistuje").status_code == 404
