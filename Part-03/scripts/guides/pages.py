"""Generate private reader pages for every handbook, after build.py."""
import fitz, json
from PIL import Image
from pathlib import Path
root=Path('lib/pdf')
(root/'pages').mkdir(exist_ok=True)
for record in json.loads((root/'index.json').read_text()):
 with fitz.open(root/(record['id']+'.pdf')) as doc:
  for page in doc:
   pix=page.get_pixmap(matrix=fitz.Matrix(1.9,1.9))
   Image.frombytes('RGB',(pix.width,pix.height),pix.samples).save(root/'pages'/f"{record['id']}-{page.number}.webp",quality=86,method=4)
