"""Generovanie 3D hlavy (fáza 4) – worker vo vlákne na pozadí, berie úlohy po jednej.

Režimy:
  triposr / triposr-multiview – lokálny model z jedného alebo troch portrétov,
  landmark – lokálny experiment: body z troch pohľadov deformujú tvár existujúceho templatu,
  hunyuan – Hugging Face Space tencent/Hunyuan3D-2mv cez gradio_client (potrebuje HF_TOKEN),
  mock    – bez internetu: chvíľu počká a vráti označený ukážkový template.
  auto    – hunyuan, ak je HF_TOKEN a gradio_client, inak mock.
"""

from __future__ import annotations

import logging
import shutil
import threading
import time
from pathlib import Path

from db import connect, now
from scan_check import POSES

log = logging.getLogger("generator")


def generator_mode(cfg) -> str:
    mode = cfg["GENERATOR"]
    if mode in ("landmark", "triposr", "triposr-multiview", "hunyuan", "mock"):
        return mode
    if cfg["HF_TOKEN"]:
        try:
            import gradio_client  # noqa: F401
            return "hunyuan"
        except ImportError:
            log.warning("HF_TOKEN je nastavený, ale chýba balík gradio_client – používam mock.")
    return "mock"


def required_poses(mode: str) -> tuple[str, ...]:
    return ("front",) if mode == "triposr" else POSES


def uses_landmarks(mode: str) -> bool:
    return mode in ("landmark", "triposr-multiview")


def expected_seconds(cfg) -> float:
    return cfg["MOCK_SECONDS"] if generator_mode(cfg) == "mock" else cfg["EXPECTED_SECONDS"]


def progress_of(row, cfg) -> int:
    """Odhad priebehu 0–100 pre ukazovateľ v konfigurátore."""
    if row["status"] == "done":
        return 100
    if row["status"] != "generating":
        return 0
    if not row["gen_started_at"]:
        return 3
    elapsed = now() - row["gen_started_at"]
    return int(min(95, 5 + elapsed / max(expected_seconds(cfg), 1) * 90))


# --------------------------------------------------------------------------- generátory

def _find_glb(result) -> Path | None:
    """gradio vracia cestu/cesty v rôznych tvaroch – nájdeme prvý .glb (alebo .obj/.ply)."""
    stack = [result]
    while stack:
        item = stack.pop()
        if isinstance(item, (list, tuple)):
            stack.extend(item)
        elif isinstance(item, dict):
            stack.extend(item.values())
        elif isinstance(item, str) and item.lower().endswith((".glb", ".obj", ".ply")) and Path(item).exists():
            return Path(item)
    return None


def generate_hunyuan(cfg, shots: dict[str, Path], out: Path) -> Path:
    from gradio_client import Client, handle_file

    left, right = shots["left"], shots["right"]
    if cfg["SWAP_LEFT_RIGHT"]:
        left, right = right, left
    client = Client(cfg["HF_SPACE"], hf_token=cfg["HF_TOKEN"])
    # Presné parametre over cez client.view_api() – viď docs/postup-projektu.md, fáza 4.
    result = client.predict(
        mv_image_front=handle_file(str(shots["front"])),
        mv_image_left=handle_file(str(left)),
        mv_image_right=handle_file(str(right)),
        check_box_rembg=False,           # pozadie sme už odstránili lokálne
        api_name="/shape_generation",
    )
    glb = _find_glb(result)
    if not glb:
        raise RuntimeError("Space nevrátil 3D model.")
    out.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy(glb, out.with_suffix(glb.suffix))
    return out.with_suffix(glb.suffix)


def generate_mock(cfg, shots: dict[str, Path], out: Path) -> Path | None:
    end = time.time() + cfg["MOCK_SECONDS"]
    while time.time() < end:
        time.sleep(0.2)
    import numpy as np
    from photo_head import ASSETS, write_glb
    with np.load(ASSETS / "photo_template.npz", allow_pickle=False) as mesh:
        write_glb(out, mesh["vertices"], mesh["faces"])
    return out


def postprocess(model: Path | None) -> Path | None:
    """TODO (fáza 4): odrezať pri krku, zmenšiť na veľkosť figúrky, spojiť s podstavcom
    (assets/pawn_base.stl) cez trimesh + manifold3d a exportovať STL pre tlač."""
    return model


# --------------------------------------------------------------------------- worker

class Worker(threading.Thread):
    def __init__(self, app):
        super().__init__(daemon=True, name="generator")
        self.app = app
        self.stop_event = threading.Event()

    def run(self) -> None:
        cfg = self.app.config
        log.info("Generátor beží v režime: %s", generator_mode(cfg))
        while not self.stop_event.is_set():
            try:
                if not self.process_next():
                    self.stop_event.wait(1.0)
            except Exception:  # pragma: no cover – worker nesmie spadnúť
                log.exception("Chyba vo workeri")
                self.stop_event.wait(2.0)

    def process_next(self) -> bool:
        cfg = self.app.config
        conn = connect(cfg["DB_PATH"])
        try:
            row = conn.execute(
                "SELECT * FROM players WHERE status = 'generating' AND gen_started_at IS NULL "
                "ORDER BY gen_queued_at LIMIT 1"
            ).fetchone()
            if not row:
                return False
            conn.execute("UPDATE players SET gen_started_at = ?, error = NULL WHERE id = ?", (now(), row["id"]))
            conn.commit()

            kind = generator_mode(cfg)
            shots = {}
            for pose in required_poses(kind):
                s = conn.execute(
                    "SELECT prepared_path FROM shots WHERE player_id = ? AND token = ? AND pose = ? AND ok = 1 "
                    "ORDER BY id DESC LIMIT 1", (row["id"], row["input_token"], pose)).fetchone()
                if not s or not s["prepared_path"]:
                    self._fail(conn, row["id"], "Chýbajú pripravené zábery – treba nový sken.")
                    return True
                shots[pose] = Path(s["prepared_path"])

            out = Path(cfg["DATA_DIR"]) / "models" / f"player_{row['id']}_v{row['scan_version']}.glb"
            try:
                if kind == "landmark":
                    from photo_head import generate_photo_head
                    model = generate_photo_head(shots, out, row["color"])
                elif kind in ("triposr", "triposr-multiview"):
                    from triposr_figurine import MESH_RESOLUTION, MESH_RESOLUTIONS, generate_figurine
                    resolution = int(cfg["TRIPOSR_RESOLUTION"] or MESH_RESOLUTION)
                    if resolution not in MESH_RESOLUTIONS:
                        raise ValueError("TRIPOSR_RESOLUTION musí byť 384, 448, 512 alebo 576.")
                    model = generate_figurine(shots["front"], out, cfg["TRIPOSR_HOME"], row["color"],
                                              views=shots if kind == "triposr-multiview" else None,
                                              resolution=resolution)
                elif kind == "hunyuan":
                    model = generate_hunyuan(cfg, shots, out)
                else:
                    model = generate_mock(cfg, shots, out)
                model = postprocess(model)
                if model is None or not model.is_file():
                    raise RuntimeError("Generátor nevytvoril súbor modelu.")
            except Exception as exc:
                log.exception("Generovanie zlyhalo")
                message = str(exc) if isinstance(exc, ValueError) else "Spracovanie sa nepodarilo dokončiť. Skús ho zopakovať alebo nasnímaj nové zábery."
                self._fail(conn, row["id"], message[:300])
                return True

            conn.execute(
                "UPDATE players SET status = 'done', gen_finished_at = ?, model_path = ?, model_kind = ? "
                "WHERE id = ? AND scan_version = ? AND status = 'generating'",
                (now(), str(model), kind, row["id"], row["scan_version"]),
            )
            conn.commit()
            log.info("Hráč %s: 3D hlava hotová (%s)", row["id"], model or "bez súboru")
            return True
        finally:
            conn.close()

    @staticmethod
    def _fail(conn, player_id: int, message: str) -> None:
        conn.execute("UPDATE players SET status = 'error', error = ?, gen_finished_at = ? WHERE id = ?",
                     (message, now(), player_id))
        conn.commit()
