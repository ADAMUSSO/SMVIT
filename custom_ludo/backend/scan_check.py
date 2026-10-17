"""Kontrola a príprava záberov hlavy (fáza 3b).

Beží hneď po nahratí každého záberu z mobilu:
  1. kontrola – jas, ostrosť, tvár v zábere a jej natočenie (OpenCV, ak je nainštalované),
  2. príprava – odstránenie pozadia (rembg, ak je nainštalované), orez na hlavu, PNG 1024×1024.

Dá sa spustiť aj samostatne na ladenie bez webu:
    python scan_check.py front.jpg --pose front
"""

from __future__ import annotations

import argparse
import json
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

try:  # voliteľné – presnejšia kontrola tváre
    import cv2  # type: ignore
except ImportError:  # pragma: no cover
    cv2 = None

# OpenCV 5 presunulo Haar cascades do contrib – vtedy detekciu tváre vynecháme.
HAS_FACE_DETECTION = cv2 is not None and hasattr(cv2, "CascadeClassifier")

try:  # voliteľné – odstránenie pozadia
    from rembg import new_session, remove  # type: ignore
except ImportError:  # pragma: no cover
    new_session = remove = None

POSES = ("front", "left", "right")
OUT_SIZE = 1024

_rembg_session = None
_cascades: dict = {}


@dataclass
class Settings:
    checks: str = "full"            # full | basic
    brightness_min: float = 60
    brightness_max: float = 205
    blur_min: float = 35
    face_min_ratio: float = 0.18
    remove_background: bool = True

    @classmethod
    def from_config(cls, cfg) -> "Settings":
        return cls(
            checks=cfg["SCAN_CHECKS"],
            brightness_min=cfg["BRIGHTNESS_MIN"],
            brightness_max=cfg["BRIGHTNESS_MAX"],
            blur_min=cfg["BLUR_MIN"],
            face_min_ratio=cfg["FACE_MIN_RATIO"],
            remove_background=cfg["REMOVE_BACKGROUND"],
        )


@dataclass
class CheckResult:
    ok: bool
    reason: str = ""
    metrics: dict = field(default_factory=dict)
    face_box: tuple[int, int, int, int] | None = None   # x, y, w, h v pôvodnom obrázku


def capabilities() -> dict:
    return {"opencv": cv2 is not None, "face_detection": HAS_FACE_DETECTION, "rembg": remove is not None}


# --------------------------------------------------------------------------- pomocné

def load_image(path: Path) -> Image.Image:
    img = Image.open(path)
    img = ImageOps.exif_transpose(img)   # mobil ukladá otočenie do EXIF
    return img.convert("RGB")


def _gray(img: Image.Image, width: int = 640) -> tuple[np.ndarray, float]:
    scale = width / img.width if img.width > width else 1.0
    small = img.resize((round(img.width * scale), round(img.height * scale))) if scale != 1.0 else img
    return np.asarray(small.convert("L"), dtype=np.float32), scale


def _center(arr: np.ndarray, frac: float = 0.6) -> np.ndarray:
    h, w = arr.shape
    dh, dw = int(h * (1 - frac) / 2), int(w * (1 - frac) / 2)
    return arr[dh:h - dh, dw:w - dw]


def laplacian_variance(gray: np.ndarray) -> float:
    if cv2 is not None:
        return float(cv2.Laplacian(gray.astype(np.uint8), cv2.CV_64F).var())
    lap = (-4 * gray[1:-1, 1:-1] + gray[:-2, 1:-1] + gray[2:, 1:-1] + gray[1:-1, :-2] + gray[1:-1, 2:])
    return float(lap.var())


def _cascade(name: str):
    if name not in _cascades:
        _cascades[name] = cv2.CascadeClassifier(cv2.data.haarcascades + name)
    return _cascades[name]


def _detect(gray: np.ndarray, cascade_name: str, flip: bool = False) -> list[tuple[int, int, int, int]]:
    g8 = gray.astype(np.uint8)
    if flip:
        g8 = np.ascontiguousarray(g8[:, ::-1])
    min_side = int(min(g8.shape) * 0.12)
    found = _cascade(cascade_name).detectMultiScale(g8, scaleFactor=1.1, minNeighbors=5, minSize=(min_side, min_side))
    boxes = [tuple(int(v) for v in b) for b in (found if len(found) else [])]
    if flip:
        w = g8.shape[1]
        boxes = [(w - x - bw, y, bw, bh) for (x, y, bw, bh) in boxes]
    return boxes


# --------------------------------------------------------------------------- kontrola

def check_shot(path: Path, pose: str, s: Settings) -> CheckResult:
    if pose not in POSES:
        return CheckResult(False, "Neznámy typ záberu.")
    try:
        img = load_image(path)
    except Exception:
        return CheckResult(False, "Súbor nie je obrázok.")

    gray, scale = _gray(img)
    m: dict = {"width": img.width, "height": img.height}
    face_small = None

    # 1) Tvár a natočenie (iba s OpenCV a v režime full)
    if s.checks == "full" and HAS_FACE_DETECTION:
        frontal = _detect(gray, "haarcascade_frontalface_default.xml")
        profiles = _detect(gray, "haarcascade_profileface.xml") + _detect(gray, "haarcascade_profileface.xml", flip=True)
        m["faces_frontal"], m["faces_profile"] = len(frontal), len(profiles)

        if pose == "front":
            if not frontal:
                return CheckResult(False, "Tvár nie je vidno. Pozri sa priamo do kamery a drž mobil vo výške očí.", m)
            if len(frontal) > 1:
                return CheckResult(False, "V zábere je viac tvárí. Na zábere musíš byť sám.", m)
            face_small = frontal[0]
        else:
            if profiles:
                face_small = max(profiles, key=lambda b: b[2] * b[3])
            elif frontal:
                return CheckResult(False, "Otoč hlavu viac do strany – bokom ku kamere.", m)
            # Úplný profil sa niekedy nenájde vôbec – vtedy záber prijmeme (viď postup, fáza 3b).

        if face_small:
            ratio = face_small[2] / gray.shape[1]
            m["face_ratio"] = round(ratio, 3)
            if ratio < s.face_min_ratio:
                return CheckResult(False, "Si príliš ďaleko. Priblíž mobil k tvári.", m)

    # 2) Jas – v oblasti tváre, inak v strede záberu
    if face_small:
        x, y, w, h = face_small
        region = gray[y:y + h, x:x + w]
    else:
        region = _center(gray)
    brightness = float(region.mean())
    m["brightness"] = round(brightness, 1)
    if brightness < s.brightness_min:
        return CheckResult(False, "Záber je príliš tmavý. Otoč sa tvárou k svetlu.", m)
    if brightness > s.brightness_max:
        return CheckResult(False, "Záber je presvetlený. Ustúp od priameho svetla.", m)

    # 3) Ostrosť – rozptyl Laplaciánu v strede záberu
    blur = laplacian_variance(_center(gray))
    m["sharpness"] = round(blur, 1)
    if blur < s.blur_min:
        return CheckResult(False, "Záber je rozmazaný. Drž mobil pevne a skús to znova.", m)

    face_box = None
    if face_small:
        face_box = tuple(round(v / scale) for v in face_small)  # späť do pôvodnej veľkosti
    return CheckResult(True, "", m, face_box)


# --------------------------------------------------------------------------- príprava

def prepare_shot(raw_path: Path, out_path: Path, face_box=None, remove_background: bool = True) -> Path:
    """Odstráni pozadie, oreže na hlavu a krk a uloží PNG 1024×1024 s priehľadným pozadím.

    TODO (fáza 3b): zjednotiť mierku hlavy vo všetkých záberoch (výška temeno–brada).
    """
    global _rembg_session
    img = load_image(raw_path)

    if remove_background and remove is not None:
        if _rembg_session is None:
            _rembg_session = new_session("u2net_human_seg")
        rgba = remove(img, session=_rembg_session)
    else:
        rgba = img.convert("RGBA")

    w, h = rgba.size
    if face_box:
        x, y, bw, bh = face_box
        side = int(max(bw, bh) * 2.2)
        cx, cy = x + bw / 2, y + bh / 2 + bh * 0.25   # trochu nižšie, aby sa zmestil krk
    else:
        side = int(min(w, h) * 0.9)
        cx, cy = w / 2, h * 0.45
    box = (int(cx - side / 2), int(cy - side / 2), int(cx + side / 2), int(cy + side / 2))

    canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    crop = rgba.crop((max(0, box[0]), max(0, box[1]), min(w, box[2]), min(h, box[3])))
    canvas.paste(crop, (max(0, -box[0]), max(0, -box[1])))
    canvas = canvas.resize((OUT_SIZE, OUT_SIZE), Image.LANCZOS)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_path, "PNG")
    return out_path


# --------------------------------------------------------------------------- CLI

def main() -> None:
    parser = argparse.ArgumentParser(description="Kontrola a príprava záberu hlavy")
    parser.add_argument("image", type=Path)
    parser.add_argument("--pose", choices=POSES, default="front")
    parser.add_argument("--basic", action="store_true", help="bez detekcie tváre")
    parser.add_argument("--no-rembg", action="store_true", help="neodstraňovať pozadie")
    args = parser.parse_args()

    s = Settings(checks="basic" if args.basic else "full", remove_background=not args.no_rembg)
    res = check_shot(args.image, args.pose, s)
    out = None
    if res.ok:
        out = prepare_shot(args.image, args.image.with_name(f"{args.image.stem}_{args.pose}.png"), res.face_box, s.remove_background)
    print(json.dumps({"ok": res.ok, "reason": res.reason, "metrics": res.metrics,
                      "prepared": str(out) if out else None, "capabilities": capabilities()},
                     ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
