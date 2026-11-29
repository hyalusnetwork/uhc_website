from pathlib import Path
import sys

from PIL import Image


source = Path(sys.argv[1])
destination = Path(sys.argv[2])
with Image.open(source) as image:
    image.save(destination, "WEBP", lossless=True, method=6, exact=True)
