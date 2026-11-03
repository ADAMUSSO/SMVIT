"""Z PNG od render_figurines.py spraví obrázky pre web: web/assets/figurky/*.webp a turntable.webp.

Z priečinka custom_ludo:
    python scripts/pack_figurines.py VSTUP
"""

import sys
from pathlib import Path

from PIL import Image

SIZE = (360, 480)
TURN_SIZE = (240, 320)
GALLERY = ("sada", "doska", "detail")  # z scripts/render_gallery.py
GALLERY_SIZE = (440, 440)
OUT = Path(__file__).resolve().parents[1] / "web" / "assets" / "figurky"


def main(source: Path) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for png in sorted(source.glob("[0-3]-*.png")):
        image = Image.open(png).convert("RGBA").resize(SIZE, Image.LANCZOS)
        image.save(OUT / f"{png.stem}.webp", quality=86, method=6)

    frames = sorted(source.glob("turn-*.png"))
    if frames:
        sheet = Image.new("RGBA", (TURN_SIZE[0] * len(frames), TURN_SIZE[1]))
        for i, png in enumerate(frames):
            sheet.paste(Image.open(png).convert("RGBA").resize(TURN_SIZE, Image.LANCZOS), (TURN_SIZE[0] * i, 0))
        sheet.save(OUT / "turntable.webp", quality=84, method=6)

    for name in GALLERY:
        png = source / f"{name}.png"
        if png.exists():
            Image.open(png).convert("RGBA").resize(GALLERY_SIZE, Image.LANCZOS).save(OUT / f"{name}.webp", quality=84, method=6)


if __name__ == "__main__":
    main(Path(sys.argv[1]))
