"""Konfigurácia backendu – všetko sa dá prepísať premennými prostredia alebo súborom .env."""

from __future__ import annotations

import os
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent
PROJECT_DIR = BACKEND_DIR.parent


def _load_dotenv() -> None:
    """Jednoduché načítanie .env (bez závislosti na python-dotenv)."""
    env_file = BACKEND_DIR / ".env"
    if not env_file.exists():
        return
    for line in env_file.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, value = line.partition("=")
        os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


_load_dotenv()


def _bool(name: str, default: bool) -> bool:
    return os.environ.get(name, str(default)).strip().lower() in {"1", "true", "yes", "on"}


class Config:
    # Cesty
    WEB_DIR = Path(os.environ.get("WEB_DIR", PROJECT_DIR / "web")).resolve()
    DATA_DIR = Path(os.environ.get("DATA_DIR", PROJECT_DIR / "data")).resolve()
    # Dokumentácia projektu (KNIFE šablóna, `cd knife && make build-hravo`) – servuje sa na /docs/
    DOCS_DIR = Path(os.environ.get("DOCS_DIR", PROJECT_DIR.parent / "knife" / "publishing" / "docusaurus" / "build")).resolve()

    # Server
    HOST = os.environ.get("HOST", "0.0.0.0")
    PORT = int(os.environ.get("PORT", "8443"))
    HTTPS = _bool("HTTPS", True)                       # kamera v mobile funguje iba cez HTTPS
    PUBLIC_BASE_URL = os.environ.get("PUBLIC_BASE_URL", "").rstrip("/")  # prázdne = automaticky IP notebooku

    # Sken
    TOKEN_TTL_MINUTES = int(os.environ.get("TOKEN_TTL_MINUTES", "30"))
    APP_CLIP_INVOCATION_URL = os.environ.get("APP_CLIP_INVOCATION_URL", "").strip()
    APPLE_APP_ID_PREFIX = os.environ.get("APPLE_APP_ID_PREFIX", "").strip()
    IOS_APP_BUNDLE_ID = os.environ.get("IOS_APP_BUNDLE_ID", "sk.nikolas.ludo.scanner").strip()
    IOS_APP_STORE_ID = os.environ.get("IOS_APP_STORE_ID", "").strip()
    MAX_UPLOAD_MB = int(os.environ.get("MAX_UPLOAD_MB", "10"))
    SCAN_CHECKS = os.environ.get("SCAN_CHECKS", "full")    # full = s detekciou tváre (OpenCV), basic = iba jas a ostrosť
    BRIGHTNESS_MIN = float(os.environ.get("BRIGHTNESS_MIN", "60"))
    BRIGHTNESS_MAX = float(os.environ.get("BRIGHTNESS_MAX", "205"))
    BLUR_MIN = float(os.environ.get("BLUR_MIN", "35"))     # rozptyl Laplaciánu – doladiť na reálnych fotkách
    FACE_MIN_RATIO = float(os.environ.get("FACE_MIN_RATIO", "0.18"))
    REMOVE_BACKGROUND = _bool("REMOVE_BACKGROUND", True)   # použije rembg, ak je nainštalovaný
    SWAP_LEFT_RIGHT = _bool("SWAP_LEFT_RIGHT", False)      # overiť vo fáze 1, či "Left" v Space = ľavá strana tváre

    # Generovanie 3D hlavy
    HF_TOKEN = os.environ.get("HF_TOKEN", "")
    HF_SPACE = os.environ.get("HF_SPACE", "tencent/Hunyuan3D-2mv")
    GENERATOR = os.environ.get("GENERATOR", "landmark")    # landmark | triposr | triposr-multiview | auto | hunyuan | mock
    TRIPOSR_HOME = Path(os.environ.get("TRIPOSR_HOME", PROJECT_DIR.parent / ".local-3d")).resolve()
    TRIPOSR_RESOLUTION = os.environ.get("TRIPOSR_RESOLUTION")
    MOCK_SECONDS = float(os.environ.get("MOCK_SECONDS", "15"))
    EXPECTED_SECONDS = float(os.environ.get("EXPECTED_SECONDS", "60"))
    START_WORKER = _bool("START_WORKER", True)
