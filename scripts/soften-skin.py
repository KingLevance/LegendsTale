"""A Meshy model's painted skin, brought into line with everybody else's in the game: the fine lines and the glints that
   are painted on it smoothed into flat patches of colour, the blacks up a little and the whites down. (The faces are left
   with their lines.)
     python3 scripts/soften-skin.py assets/models/m_krampus.glb out.glb [x,y,r ...]     each a face, in pixels of 1024"""
import io, json, struct, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

src, dst, *faces = sys.argv[1:]
b = open(src, 'rb').read()
n = struct.unpack('<I', b[12:16])[0]
j = json.loads(b[20:20 + n])
body = b[20 + n + 8:]
view = j['images'][0]['bufferView']
parts = [body[v.get('byteOffset', 0):][:v['byteLength']] for v in j['bufferViews']]
im = Image.open(io.BytesIO(parts[view])).convert('RGB')
flat = im.filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.MedianFilter(5))
keep = Image.new('L', im.size, 0)
for f in faces:
    x, y, r = map(float, f.split(','))
    ImageDraw.Draw(keep).ellipse((x - r, y - r, x + r, y + r), fill=210)
c = np.asarray(Image.composite(im, flat, keep.filter(ImageFilter.GaussianBlur(8)))).astype(float) / 255
light = c @ [.3, .59, .11]
c = c * ((.07 + .75 * light) / np.maximum(light, .04))[..., None].clip(0, 2.2)
out = io.BytesIO()
Image.fromarray((c.clip(0, 1) * 255).astype('uint8')).save(out, 'JPEG', quality=88)
parts[view] = out.getvalue()
body = b''
for v, p in zip(j['bufferViews'], parts):
    body += b'\0' * (-len(body) % 4)
    v['byteOffset'], v['byteLength'] = len(body), len(p)
    body += p
body += b'\0' * (-len(body) % 4)
j['buffers'][0]['byteLength'] = len(body)
head = json.dumps(j, separators=(',', ':')).encode()
head += b' ' * (-len(head) % 4)
open(dst, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(head) + len(body)) + struct.pack('<I4s', len(head), b'JSON') + head + struct.pack('<I4s', len(body), b'BIN\0') + body)
