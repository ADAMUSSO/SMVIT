"""Hravo – lokálny server (Flask).

Servuje frontend z ../web, API na /api a beží cez HTTPS, aby mobil povolil kameru.

Spustenie:
    pip install -r requirements.txt
    python app.py
"""

from __future__ import annotations

import logging
from pathlib import Path
from urllib.parse import urlsplit

from flask import Flask, redirect, send_from_directory

from api import bp as api_bp
from config import Config
from db import close_db, init_db
from generator import Worker, generator_mode
from netutil import ensure_certificate, lan_ip
from scan_check import capabilities
from scanner import validate_app_clip_url
from clip_web import bp as clip_web_bp, validate_clip_web_config


def create_app(overrides: dict | None = None) -> Flask:
    app = Flask(__name__, static_folder=None)
    app.config.from_object(Config)
    if overrides:
        app.config.update(overrides)
    app.config["APP_CLIP_INVOCATION_URL"] = validate_app_clip_url(app.config["APP_CLIP_INVOCATION_URL"])
    validate_clip_web_config(app.config)
    data_dir = Path(app.config["DATA_DIR"])
    app.config["DB_PATH"] = data_dir / "hravo.db"
    legacy_db = data_dir / "hlavicky.db"  # pôvodný názov projektu – existujúce dáta sa presunú
    if legacy_db.exists() and not app.config["DB_PATH"].exists():
        legacy_db.rename(app.config["DB_PATH"])
    app.config["MAX_CONTENT_LENGTH"] = app.config["MAX_UPLOAD_MB"] * 1024 * 1024

    init_db(app.config["DB_PATH"])
    app.teardown_appcontext(close_db)
    app.register_blueprint(api_bp)
    app.register_blueprint(clip_web_bp)

    web_dir = Path(app.config["WEB_DIR"])

    @app.get("/")
    def index():
        return send_from_directory(web_dir, "index.html")

    @app.get("/scan/<token>")
    def scan_short(token: str):
        # Pekná adresa z postupu (/scan/<token>) → skenovacia stránka
        return redirect(f"/sken.html?token={token}")

    @app.get("/<path:path>")
    def static_files(path: str):
        return send_from_directory(web_dir, path)

    @app.after_request
    def no_cache(resp):
        # Počas vývoja nech mobil aj počítač vždy načítajú aktuálne súbory
        if resp.mimetype in ("text/html", "text/javascript", "application/javascript", "text/css") and not resp.cache_control.no_store:
            resp.headers["Cache-Control"] = "no-cache"
        return resp

    if app.config["START_WORKER"]:
        worker = Worker(app)
        worker.start()
        app.extensions["generator_worker"] = worker

    return app


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
    logging.getLogger("werkzeug").setLevel(logging.WARNING)
    app = create_app()
    cfg = app.config
    ip = lan_ip()

    ssl_context = None
    scheme = "http"
    if cfg["HTTPS"]:
        cert_names = [ip, "127.0.0.1"]
        public_host = urlsplit(cfg["PUBLIC_BASE_URL"]).hostname
        if public_host:
            cert_names.append(public_host)
        cert = ensure_certificate(Path(cfg["DATA_DIR"]) / "certs", cert_names)
        if cert:
            ssl_context, scheme = (str(cert[0]), str(cert[1])), "https"
        else:
            print("! Chýba balík 'cryptography' – server beží bez HTTPS, kamera v mobile nepôjde.")

    base = cfg["PUBLIC_BASE_URL"] or f"{scheme}://{ip}:{cfg['PORT']}"
    caps = capabilities()
    print(
        "\n  Hravo – lokálny server\n"
        f"  Počítač:  {scheme}://localhost:{cfg['PORT']}\n"
        f"  Mobil:    {base}   (rovnaká Wi-Fi; certifikát v mobile potvrď)\n"
        f"  Generátor 3D: {generator_mode(cfg)}   Kontrola záberov: {cfg['SCAN_CHECKS']}"
        f" (detekcia tváre: {'áno' if caps['face_detection'] else 'nie'}, rembg: {'áno' if caps['rembg'] else 'nie'})\n"
        f"  Dáta:     {cfg['DATA_DIR']}\n"
    )
    app.run(host=cfg["HOST"], port=cfg["PORT"], ssl_context=ssl_context, threaded=True, debug=False)


if __name__ == "__main__":
    main()
