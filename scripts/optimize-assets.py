"""Re-encode the site's derived images from the full-size source art.

Source art lives in source_assets/img/ (kept out of the published build via
.gitignore); every derived file is written into assets/img/, which is what the
site actually ships. Run from anywhere:

    python scripts/optimize-assets.py

Needs Python 3 with Pillow (pip install pillow).
"""
import os
import zipfile
from PIL import Image

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = os.path.join(root, "source_assets", "img")
if not os.path.isdir(src):
    # Older layout: originals sat beside the derived files.
    src = os.path.join(root, "assets", "img")
img = os.path.join(root, "assets", "img")
os.makedirs(img, exist_ok=True)


def save_webp(name, dest_name, size=None, quality=90):
    im = Image.open(os.path.join(src, name)).convert("RGBA")
    if size:
        im = im.resize(size, Image.LANCZOS)
    dest = os.path.join(img, dest_name)
    im.save(dest, "WEBP", quality=quality, method=6)
    print(dest_name, os.path.getsize(dest))


def save_png(im, name):
    dest = os.path.join(img, name)
    im.save(dest, "PNG", optimize=True)
    print(name, os.path.getsize(dest))


# Hero cube art
save_webp("amethyst-cube.png", "amethyst-cube.webp", (760, 760), 88)

# Logo mark
save_webp("logo.png", "logo-192.webp", (192, 192), 92)

# OG cover (JPEG, 2048x1152) — matches og:image:width/height in index.html
og = Image.open(os.path.join(src, "og-banner.png")).convert("RGB")
if og.size != (2048, 1152):
    og = og.resize((2048, 1152), Image.LANCZOS)
og_path = os.path.join(img, "og-cover.jpg")
og.save(og_path, "JPEG", quality=88, optimize=True, progressive=True)
print("og-cover.jpg", os.path.getsize(og_path))

# Favicons / touch icon on brand background
logo = Image.open(os.path.join(src, "logo.png")).convert("RGBA")
for name, size, pad in (("favicon-32.png", 32, 2), ("favicon-192.png", 192, 12), ("apple-touch-icon.png", 180, 16)):
    canvas = Image.new("RGBA", (size, size), (11, 7, 20, 255))
    inner = size - pad * 2
    mark = logo.resize((inner, inner), Image.LANCZOS)
    canvas.alpha_composite(mark, (pad, pad))
    save_png(canvas.convert("RGB"), name)

# Resource pack thumbnail straight out of the pack zip
pack = os.path.join(root, "assets", "downloads", "vunilow-verity-pack.zip")
with zipfile.ZipFile(pack) as z:
    data = z.read("pack.png")
with open(os.path.join(img, "pack-thumb.png"), "wb") as f:
    f.write(data)
save_webp("pack-thumb.png", "pack-thumb.webp", (256, 256), 90)
os.remove(os.path.join(img, "pack-thumb.png"))
