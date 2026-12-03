"""Monta o HTML portátil usado pela demonstração e pelo painel Django."""
import base64
from pathlib import Path

root = Path(__file__).resolve().parents[1]
demo = root / "demo"
html = (demo / "layout.html").read_text()
for marker, name in {
    "/* STYLE */": "painel.css",
    "/* DATA */": "movimentos.js",
    "/* OPERATIONS */": "operacoes.js",
    "/* APP */": "painel.js",
}.items():
    html = html.replace(marker, (demo / name).read_text())
for marker, name, mime in [
    ("BRAND_IMAGE", "matriz.webp", "image/webp"),
    ("DISPLAY_FONT", "space-grotesk-600.woff2", "font/woff2"),
]:
    encoded = base64.b64encode((demo / "brand" / name).read_bytes()).decode("ascii")
    html = html.replace(marker, f"data:{mime};base64,{encoded}")
html = html.replace("/* FONT_LICENSE */", "/* " + (demo / "brand/space-grotesk-OFL.txt").read_text() + " */")
(root / "index.html").write_text(html)
