"""
Extracts the artwork images embedded in an artist's portfolio PDF.

Usage:  python ExtractPortfolioImages.py <portfolio.pdf> <output_dir> [max_images]
Prints: JSON list of saved PNG paths, e.g. ["/tmp/x/page1-0.png", ...]
Images smaller than 150x150 (logos, icons) are skipped.
"""
import io
import json
import os
import sys

import PyPDF2
from PIL import Image

MIN_SIDE = 150


def extract(pdf_path, out_dir, max_images=12):
    os.makedirs(out_dir, exist_ok=True)
    saved = []
    reader = PyPDF2.PdfReader(pdf_path)
    for page_no, page in enumerate(reader.pages, start=1):
        try:
            images = list(page.images)
        except Exception:
            continue  # unsupported image encoding on this page
        for idx, img in enumerate(images):
            try:
                pil = Image.open(io.BytesIO(img.data))
                if min(pil.size) < MIN_SIDE:
                    continue
                path = os.path.join(out_dir, f"page{page_no}-{idx}.png")
                pil.convert("RGB").save(path, "PNG")
                saved.append(path)
            except Exception:
                continue
            if len(saved) >= max_images:
                return saved
    return saved


if __name__ == "__main__":
    if len(sys.argv) < 3:
        print(json.dumps({"error": "usage: ExtractPortfolioImages.py <pdf> <out_dir> [max]"}))
        sys.exit(1)
    limit = int(sys.argv[3]) if len(sys.argv) > 3 else 12
    try:
        print(json.dumps(extract(sys.argv[1], sys.argv[2], limit)))
    except Exception as e:
        print(json.dumps({"error": str(e)}))
        sys.exit(1)
