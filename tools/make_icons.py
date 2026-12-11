"""Generates the PWA icons (CW monogram in the brand colours) into frontend/public/icons. Not shipped."""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

BRAND, INK = "#2f6f7e", "#ffffff"  # --accent / --accent-ink in frontend/src/styles.css
OUT = Path(__file__).resolve().parent.parent / "frontend" / "public" / "icons"


def font(size):
    for name in ("arialbd.ttf", "DejaVuSans-Bold.ttf", "Arial Bold.ttf"):
        try:
            return ImageFont.truetype(name, size)
        except OSError:
            continue
    sys.exit("no bold TrueType font found")


def make(size, text_ratio, rounded):
    img = Image.new("RGBA", (size, size), BRAND if not rounded else (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if rounded:
        d.rounded_rectangle((0, 0, size - 1, size - 1), radius=size // 5, fill=BRAND)
    f = font(int(size * text_ratio))
    d.text((size / 2, size / 2), "CW", font=f, fill=INK, anchor="mm")
    return img


OUT.mkdir(parents=True, exist_ok=True)
make(192, 0.46, True).save(OUT / "icon-192.png")
make(512, 0.46, True).save(OUT / "icon-512.png")
# maskable: full-bleed background, glyphs inside the central 80% safe zone (text width ~ 50% of the canvas)
make(512, 0.36, False).save(OUT / "maskable-512.png")
