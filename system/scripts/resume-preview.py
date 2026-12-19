"""Render public/portfolio/Resume.pdf (page 1) to public/portfolio/resume-preview.webp.

Used by the résumé viewer on phones, where browsers cannot show a PDF inline.
Run after the PDF changes:  npm run resume:preview
Needs Python 3 with PyMuPDF (pip install pymupdf) and Pillow (pip install pillow).
"""
import io
import sys
from pathlib import Path

import fitz  # PyMuPDF
from PIL import Image

WIDTH = 1800  # output width in px
ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "public" / "portfolio" / "Resume.pdf"
OUT = ROOT / "public" / "portfolio" / "resume-preview.webp"

with fitz.open(SRC) as doc:
    page = doc[0]
    zoom = WIDTH / page.rect.width
    pix = page.get_pixmap(matrix=fitz.Matrix(zoom, zoom), alpha=False)
    img = Image.open(io.BytesIO(pix.tobytes("png"))).convert("RGB")

img.save(OUT, "WEBP", quality=88, method=6)
print(f"{OUT.relative_to(ROOT)}  {img.width}x{img.height}  {OUT.stat().st_size // 1024} KB", file=sys.stdout)
