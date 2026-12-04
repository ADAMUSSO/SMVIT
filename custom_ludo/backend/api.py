"""REST API pre konfigurátor (počítač) a skenovaciu stránku (mobil)."""

from __future__ import annotations

import json
import logging
import random
import re
import secrets
import hashlib
import tempfile
from datetime import datetime
from pathlib import Path

from flask import Blueprint, current_app, jsonify, request, send_file

from db import get_db, now
from generator import generator_mode, progress_of, required_poses, uses_landmarks
from netutil import lan_ip
from scan_check import Settings, capabilities, check_shot, prepare_shot
from scanner import scanner_handoff, validate_pointcloud
from photo_head import validate_face

log = logging.getLogger("api")
bp = Blueprint("api", __name__, url_prefix="/api")

HEX_COLOR = re.compile(r"^#[0-9A-Fa-f]{6}$")
EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
POSE_LABEL = {"front": "spredu", "left": "vľavo", "right": "vpravo"}


def error(message: str, code: int):
    return jsonify({"error": message}), code


def public_base_url() -> str:
    """Adresa, ktorú otvorí mobil z QR kódu – nikdy nie localhost."""
    cfg = current_app.config
    if cfg["PUBLIC_BASE_URL"]:
        return cfg["PUBLIC_BASE_URL"]
    host = request.host.split(":")[0]
    if host not in ("localhost", "127.0.0.1", "::1"):
        return request.host_url.rstrip("/")
    scheme = "https" if cfg["HTTPS"] else "http"
    return f"{scheme}://{lan_ip()}:{cfg['PORT']}"


def find_player(design_id: str, local_id: int):
    return get_db().execute(
        "SELECT * FROM players WHERE design_id = ? AND local_id = ?", (design_id, local_id)
    ).fetchone()


def token_row(token: str):
    """(token, hráč) alebo chybová odpoveď."""
    row = get_db().execute(
        "SELECT t.token, t.expires_at, t.finished_at, p.* FROM scan_tokens t "
        "JOIN players p ON p.id = t.player_id WHERE t.token = ?", (token,)
    ).fetchone()
    if row is None:
        return None, error("Odkaz na sken neexistuje.", 404)
    if row["expires_at"] < now():
        return None, error("Platnosť odkazu vypršala. Vygeneruj nový QR kód.", 410)
    return row, None


def frontend_status(status: str) -> str:
    return "waiting" if status == "scanning" else status


# --------------------------------------------------------------------------- základ

@bp.get("/health")
def health():
    cfg = current_app.config
    return jsonify({
        "ok": True,
        "generator": generator_mode(cfg),
        "checks": cfg["SCAN_CHECKS"],
        "capabilities": capabilities(),
    })


@bp.post("/designs")
def create_design():
    design_id = secrets.token_hex(12)
    db = get_db()
    db.execute("INSERT INTO designs (id, created_at) VALUES (?, ?)", (design_id, now()))
    db.commit()
    return jsonify({"designId": design_id}), 201


@bp.get("/designs/<design_id>")
def get_design(design_id: str):
    row = get_db().execute("SELECT id FROM designs WHERE id = ?", (design_id,)).fetchone()
    if not row:
        return error("Návrh neexistuje.", 404)
    return jsonify({"designId": row["id"]})


# --------------------------------------------------------------------------- hráči (počítač)

@bp.post("/designs/<design_id>/players/<int:local_id>/scan-token")
def create_scan_token(design_id: str, local_id: int):
    db = get_db()
    if not db.execute("SELECT 1 FROM designs WHERE id = ?", (design_id,)).fetchone():
        return error("Návrh neexistuje.", 404)
    body = request.get_json(silent=True) or {}
    name = str(body.get("name") or "").strip()[:40]
    color = str(body.get("color") or "#16161D")
    if not HEX_COLOR.match(color):
        return error("Neplatná farba.", 400)

    player = find_player(design_id, local_id)
    if player is None:
        db.execute(
            "INSERT INTO players (design_id, local_id, name, color, created_at) VALUES (?, ?, ?, ?, ?)",
            (design_id, local_id, name, color, now()),
        )
        player = find_player(design_id, local_id)
    else:
        db.execute("UPDATE players SET name = ?, color = ? WHERE id = ?", (name, color, player["id"]))

    token = secrets.token_urlsafe(16)
    expires = now() + current_app.config["TOKEN_TTL_MINUTES"] * 60
    db.execute("INSERT INTO scan_tokens (token, player_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
               (token, player["id"], expires, now()))
    db.commit()
    return jsonify({
        "token": token,
        "url": f"{public_base_url()}/sken.html?token={token}",
        "expiresAt": int(expires * 1000),
    }), 201


@bp.put("/designs/<design_id>/players/<int:local_id>")
def update_player(design_id: str, local_id: int):
    """Meno a farba hráča (aby mobil ukázal aktuálne meno)."""
    db = get_db()
    if not db.execute("SELECT 1 FROM designs WHERE id = ?", (design_id,)).fetchone():
        return error("Návrh neexistuje.", 404)
    body = request.get_json(silent=True) or {}
    name = str(body.get("name") or "").strip()[:40]
    color = str(body.get("color") or "#16161D")
    if not HEX_COLOR.match(color):
        return error("Neplatná farba.", 400)
    if find_player(design_id, local_id) is None:
        db.execute("INSERT INTO players (design_id, local_id, name, color, created_at) VALUES (?, ?, ?, ?, ?)",
                   (design_id, local_id, name, color, now()))
    else:
        db.execute("UPDATE players SET name = ?, color = ? WHERE design_id = ? AND local_id = ?",
                   (name, color, design_id, local_id))
    db.commit()
    return jsonify({"ok": True})


@bp.get("/designs/<design_id>/players/<int:local_id>/status")
def player_status(design_id: str, local_id: int):
    p = find_player(design_id, local_id)
    if p is None:
        # hráč ešte nemá na serveri nič – pre frontend je to „čaká na sken“
        return jsonify({"status": "waiting", "progress": 0, "error": None, "scanVersion": 0,
                        "genStartedAt": None, "modelUrl": None, "known": False})
    has_model = bool(p["model_path"]) and Path(p["model_path"]).exists()
    return jsonify({
        "status": frontend_status(p["status"]),
        "progress": progress_of(p, current_app.config),
        "error": p["error"],
        "scanVersion": p["scan_version"],
        "genStartedAt": int((p["gen_queued_at"] or 0) * 1000) or None,
        "modelUrl": f"/api/designs/{design_id}/players/{local_id}/model" if has_model else None,
        "modelKind": p["model_kind"],
        "stlUrl": f"/api/designs/{design_id}/players/{local_id}/model.stl" if has_model and Path(p["model_path"]).with_suffix(".stl").is_file() else None,
        "known": True,
        "scanUrl": f"/api/designs/{design_id}/players/{local_id}/scan" if p["status"] == "scan_received" else None,
    })


@bp.get("/designs/<design_id>/players/<int:local_id>/scan")
def player_scan(design_id: str, local_id: int):
    p = find_player(design_id, local_id)
    scan = get_db().execute(
        "SELECT raw_path FROM scan_uploads WHERE player_id = ? AND scan_version = ?",
        (p["id"], p["scan_version"]),
    ).fetchone() if p else None
    if not scan or not Path(scan["raw_path"]).is_file():
        return error("3D sken nie je dostupný.", 404)
    return send_file(scan["raw_path"], mimetype="application/octet-stream", as_attachment=True,
                     download_name="hravo-scan.ply")


@bp.post("/designs/<design_id>/players/<int:local_id>/retry")
def retry(design_id: str, local_id: int):
    """Technické zopakovanie generovania bez nového skenu (FR04)."""
    p = find_player(design_id, local_id)
    if p is None:
        return error("Hráč neexistuje.", 404)
    if p["status"] != "error":
        return error("Generovanie nie je v chybovom stave.", 409)
    db = get_db()
    db.execute(
        "UPDATE players SET status = 'generating', error = NULL, gen_queued_at = ?, "
        "gen_started_at = NULL, gen_finished_at = NULL WHERE id = ?", (now(), p["id"]))
    db.commit()
    return jsonify({"status": "generating"})


@bp.get("/designs/<design_id>/players/<int:local_id>/model")
def player_model(design_id: str, local_id: int):
    p = find_player(design_id, local_id)
    if p is None or not p["model_path"] or not Path(p["model_path"]).exists():
        return error("Model ešte nie je hotový.", 404)
    return send_file(p["model_path"], mimetype="model/gltf-binary")


@bp.get("/designs/<design_id>/players/<int:local_id>/model.stl")
def player_stl(design_id: str, local_id: int):
    p = find_player(design_id, local_id)
    path = Path(p["model_path"]).with_suffix(".stl") if p and p["model_path"] else None
    if not path or not path.is_file():
        return error("STL ešte nie je pripravené.", 404)
    filename = "hravo-figurka.stl" if p["model_kind"] in ("triposr", "triposr-multiview") else "hravo-experimental.stl"
    return send_file(path, mimetype="model/stl", as_attachment=True, download_name=filename)


# --------------------------------------------------------------------------- sken (mobil)

@bp.get("/scan/<token>")
def scan_info(token: str):
    row, err = token_row(token)
    if err:
        return err
    done = [r["pose"] for r in get_db().execute(
        "SELECT DISTINCT pose FROM shots WHERE token = ? AND ok = 1", (token,))]
    mode = generator_mode(current_app.config)
    return jsonify({
        "playerId": row["local_id"],
        "name": row["name"] or f"Hráč {row['local_id']}",
        "color": row["color"],
        "expiresAt": int(row["expires_at"] * 1000),
        "posesDone": done,
        "submitted": row["finished_at"] is not None,
        "reconstruction": mode,
        "scanner": scanner_handoff(current_app.config["APP_CLIP_INVOCATION_URL"], token, public_base_url()),
        **({"video": True} if mode == "triposr-multiview" else {}),
    })


@bp.post("/scan/<token>/model")
def upload_scan_model(token: str):
    row, err = token_row(token)
    if err:
        return err
    if request.mimetype != "application/octet-stream":
        return error("Pošli PLY ako application/octet-stream.", 415)
    data = request.get_data()
    try:
        vertices = validate_pointcloud(data)
    except ValueError as exc:
        return error(str(exc), 400)
    digest = hashlib.sha256(data).hexdigest()
    db = get_db()
    temporary = None
    saved = None
    committed = False
    try:
        # Opätovné overenie pod zámkom: súbežný upload/dokončenie fotiek smie vyhrať iba raz.
        db.execute("BEGIN IMMEDIATE")
        row, err = token_row(token)
        if err:
            return err
        previous = db.execute("SELECT sha256, vertices FROM scan_uploads WHERE token = ?", (token,)).fetchone()
        if row["finished_at"] is not None:
            if previous and previous["sha256"] == digest:
                return jsonify({"status": "scan_received", "vertices": previous["vertices"]})
            return error("Tento sken je už odoslaný. Vytvor nový QR kód.", 409)
        if row["status"] == "generating":
            return error("Pre hráča práve prebieha generovanie. Počkaj na dokončenie.", 409)
        folder = Path(current_app.config["DATA_DIR"]) / "scans" / f"player_{row['id']}" / token
        folder.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(dir=folder, suffix=".tmp", delete=False) as stream:
            temporary = Path(stream.name)
            stream.write(data)
        saved = folder / "pointcloud.ply"
        temporary.replace(saved)
        version = row["scan_version"] + 1
        db.execute("INSERT INTO scan_uploads VALUES (?, ?, ?, ?, ?, ?, ?)",
                   (token, row["id"], version, str(saved), digest, vertices, now()))
        db.execute("UPDATE players SET status = 'scan_received', error = NULL, model_path = NULL, model_kind = NULL, "
                   "gen_queued_at = NULL, gen_started_at = NULL, gen_finished_at = NULL, scan_version = ? WHERE id = ?",
                   (version, row["id"]))
        db.execute("UPDATE scan_tokens SET finished_at = ? WHERE token = ?", (now(), token))
        db.commit()
        committed = True
        return jsonify({"status": "scan_received", "vertices": vertices}), 201
    finally:
        if not committed:
            db.rollback()
            if saved:
                saved.unlink(missing_ok=True)
        if temporary:
            temporary.unlink(missing_ok=True)


@bp.post("/scan/<token>/shot/<pose>")
def upload_shot(token: str, pose: str):
    row, err = token_row(token)
    if err:
        return err
    if row["finished_at"]:
        return error("Tento sken je už odoslaný. Na počítači vygeneruj nový QR kód.", 409)
    cfg = current_app.config
    mode = generator_mode(cfg)
    if pose not in required_poses(mode):
        return error("Neznámy typ záberu.", 400)
    file = request.files.get("image")
    if file is None:
        return error("Chýba obrázok.", 400)

    folder = Path(cfg["DATA_DIR"]) / "scans" / f"player_{row['id']}" / token
    folder.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now().strftime("%H%M%S%f")
    raw = folder / f"{pose}_{stamp}.jpg"
    file.save(raw)

    face = None
    if uses_landmarks(mode):
        try:
            from scan_check import load_image
            face_text = request.form.get("face", "")
            if len(face_text) > 100_000:
                raise ValueError("Príliš veľké údaje tváre.")
            face = validate_face(json.loads(face_text), pose, load_image(raw).size,
                                 min_profile_yaw=25 if mode == "triposr-multiview" else 30)
        except (ValueError, TypeError, OSError) as exc:
            raw.unlink(missing_ok=True)
            return error(str(exc) if not isinstance(exc, json.JSONDecodeError) else "Chýbajú body tváre. Obnov stránku.", 400)

    settings = Settings.from_config(cfg)
    if face:
        settings.checks = "basic"  # MediaPipe pose/face checks replace Haar heuristics for this mode.
    result = check_shot(raw, pose, settings)
    prepared = None
    if result.ok:
        try:
            if mode in ("triposr", "triposr-multiview"):
                prepared = raw  # The local generator crops and removes the background itself.
            else:
                prepared = prepare_shot(raw, folder / f"{pose}.png", result.face_box,
                                        cfg["REMOVE_BACKGROUND"] and not face)
            if face:
                prepared.with_suffix(".face.json").write_text(json.dumps(face))
                result.metrics["yaw"] = face["yaw"]
        except Exception:
            log.exception("Príprava záberu zlyhala")
            result.ok, result.reason = False, "Záber sa nepodarilo spracovať. Skús to znova."

    db = get_db()
    db.execute(
        "INSERT INTO shots (player_id, token, pose, ok, reason, metrics, raw_path, prepared_path, created_at) "
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        (row["id"], token, pose, int(result.ok), result.reason, json.dumps(result.metrics),
         str(raw), str(prepared) if prepared else None, now()),
    )
    if row["status"] in ("waiting", "done", "error"):
        db.execute("UPDATE players SET status = CASE WHEN status = 'waiting' THEN 'scanning' ELSE status END WHERE id = ?",
                   (row["id"],))
    db.commit()
    log.info("Hráč %s, záber %s: %s %s", row["id"], pose, "OK" if result.ok else "ZLÝ", result.reason or result.metrics)
    return jsonify({"ok": result.ok, "reason": result.reason, "dôvod": result.reason, "metrics": result.metrics})


@bp.post("/scan/<token>/finish")
def finish_scan(token: str):
    db = get_db()
    db.execute("BEGIN IMMEDIATE")
    row, err = token_row(token)
    if err:
        return err
    if row["finished_at"] is not None or row["status"] == "generating":
        return error("Sken je už odoslaný alebo sa práve generuje. Vytvor nový QR kód.", 409)
    mode = generator_mode(current_app.config)
    missing = [POSE_LABEL[p] for p in required_poses(mode) if not db.execute(
        "SELECT 1 FROM shots WHERE token = ? AND pose = ? AND ok = 1", (token, p)).fetchone()]
    if missing:
        return error(f"Chýbajú zábery: {', '.join(missing)}.", 400)
    if uses_landmarks(mode):
        profiles = []
        for pose in ("left", "right"):
            shot = db.execute("SELECT prepared_path FROM shots WHERE token = ? AND pose = ? AND ok = 1 ORDER BY id DESC LIMIT 1", (token, pose)).fetchone()
            try:
                profiles.append(json.loads(Path(shot["prepared_path"]).with_suffix(".face.json").read_text())["yaw"])
            except (OSError, ValueError, KeyError):
                return error("Chýbajú tvárové body. Zopakuj tri zábery.", 400)
        if profiles[0] * profiles[1] >= 0:
            return error("Oba profily sú z rovnakej strany. Zopakuj zábery z oboch strán.", 400)
    db.execute(
        "UPDATE players SET status = 'generating', error = NULL, model_path = NULL, model_kind = NULL, input_token = ?, gen_queued_at = ?, "
        "gen_started_at = NULL, gen_finished_at = NULL, scan_version = scan_version + 1 WHERE id = ?",
        (token, now(), row["id"]))
    db.execute("UPDATE scan_tokens SET finished_at = ? WHERE token = ?", (now(), token))
    db.commit()
    return jsonify({"status": "generating"})


# --------------------------------------------------------------------------- objednávky

@bp.post("/orders")
def create_order():
    body = request.get_json(silent=True) or {}
    email = str((body.get("contact") or {}).get("email") or "").strip()
    if not EMAIL.match(email):
        return error("Neplatný e-mail.", 400)
    delivery = body.get("delivery") or {}
    for field in ("name", "street", "city", "zip"):
        if not str(delivery.get(field) or "").strip():
            return error("Vyplň celú adresu doručenia.", 400)

    design = body.get("design")
    players = design.get("players") if isinstance(design, dict) else None
    uses_catalog = isinstance(design, dict) and design.get("figureMode") == "catalog"
    count = len(players) if isinstance(players, list) else 4
    if not 4 <= count <= 8 or (uses_catalog and not isinstance(players, list)):
        return error("Vyber figúrky pre 4 až 8 hráčov.", 400)

    assets = Path(current_app.config["WEB_DIR"]) / "assets"
    if uses_catalog:
        catalog_dir = assets / "catalog"
        try:
            catalog = json.loads((catalog_dir / "catalog.json").read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return error("Katalóg figúrok je momentálne nedostupný.", 503)
        available = {
            entry["id"]
            for character in catalog
            for entry in character["variants"]
            if all((catalog_dir / f"{entry['id']}.{ext}").is_file() for ext in ("glb", "stl"))
        }
        for player in players:
            variant_id = player.get("catalogId") if isinstance(player, dict) else None
            if not isinstance(variant_id, str) or variant_id not in available:
                return error("Vyber dostupnú figúrku pre každého hráča.", 400)
            color = player.get("color")
            if not isinstance(color, str) or not HEX_COLOR.fullmatch(color):
                return error("Vyber platnú farbu figúrky pre každého hráča.", 400)

    try:
        pricing = json.loads((assets / "pricing.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return error("Cenník je momentálne nedostupný.", 503)
    shipping = pricing["shipping"].get(str(delivery.get("method") or "courier"))
    if shipping is None:
        return error("Vyber spôsob doručenia.", 400)
    modeling_cents = 0 if uses_catalog else pricing["customModelingCents"]
    set_cents = pricing["catalogSetCents"] + modeling_cents + (count - 4) * pricing["extraPlayerCents"]
    shipping_cents = shipping["cents"]
    body["pricing"] = {
        "currency": pricing["currency"],
        "modelingCents": modeling_cents,
        "setCents": set_cents,
        "shippingCents": shipping_cents,
        "totalCents": set_cents + shipping_cents,
    }

    db = get_db()
    year = datetime.now().year
    for _ in range(20):
        order_id = f"HL-{year}-{random.randint(1000, 9999)}"
        if not db.execute("SELECT 1 FROM orders WHERE id = ?", (order_id,)).fetchone():
            break
    db.execute(
        "INSERT INTO orders (id, design_id, email, payload, created_at) VALUES (?, ?, ?, ?, ?)",
        (order_id, body.get("designId"), email, json.dumps(body, ensure_ascii=False), now()),
    )
    db.commit()
    # TODO (fáza 6): poslať potvrdenie cez Mailpit (SMTP). Zatiaľ iba log.
    log.info("Nová testovacia objednávka %s pre %s", order_id, email)
    return jsonify({"orderId": order_id, "pricing": body["pricing"]}), 201


@bp.app_errorhandler(413)
def too_large(_e):
    return error(f"Súbor je príliš veľký (max. {current_app.config['MAX_UPLOAD_MB']} MB).", 413)
