"""Builds web brand assets from the ORIGINAL logo file (logo/amir-logo.jpg).

The logo itself is never redrawn or altered: it is copied, resized
proportionally, or composited onto a matching dark backdrop with a feathered
edge so the JPG's square background blends into the page.
"""
import shutil
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "logo" / "amir-logo.jpg"
OUT = ROOT / "public"
BRAND = OUT / "brand"
BRAND.mkdir(parents=True, exist_ok=True)

INK = (15, 15, 18)          # #0F0F12 – sampled mid-tone of the logo backdrop
INK_LIGHT = (36, 35, 41)    # #242329 – the logo's top-right light

logo = Image.open(SRC).convert("RGB")
shutil.copyfile(SRC, BRAND / "logo.jpg")

# Proportional resizes (square source -> square outputs, no distortion)
for size, name in [(32, "favicon-32.png"), (180, "apple-touch-icon.png"), (192, "icon-192.png"), (512, "icon-512.png")]:
    logo.resize((size, size), Image.LANCZOS).save(OUT / name, optimize=True)


def feathered(img, inner=0.78):
    """Radial alpha mask that fades only the outer backdrop of the square logo."""
    w, h = img.size
    mask = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(mask)
    r = int(min(w, h) / 2 * inner)
    cx, cy = w // 2, h // 2
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=255)
    return mask.filter(ImageFilter.GaussianBlur(min(w, h) * 0.09))


def diagonal_backdrop(w, h):
    """Echo of the logo's own lighting: soft light top-right falling to ink."""
    bg = Image.new("RGB", (w, h), INK)
    glow = Image.new("L", (w, h), 0)
    ImageDraw.Draw(glow).ellipse((int(w * 0.45), -int(h * 0.6), int(w * 1.35), int(h * 0.7)), fill=150)
    glow = glow.filter(ImageFilter.GaussianBlur(h * 0.25))
    return Image.composite(Image.new("RGB", (w, h), INK_LIGHT), bg, glow)


# Open Graph share image 1200x630
W, H = 1200, 630
og = diagonal_backdrop(W, H)
L = 600
lg = logo.resize((L, L), Image.LANCZOS)
og.paste(lg, ((W - L) // 2, (H - L) // 2), feathered(lg))
og.save(OUT / "og-image.jpg", quality=88, optimize=True, progressive=True)
print("brand assets written to", OUT)
