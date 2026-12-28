"""python3 getimg.py <prompt.bin> <outprefix>: pull model pictures out of an AI Studio prompt file saved in Drive."""
import json,sys,base64,io
from PIL import Image
d=json.load(open(sys.argv[1])); n=0
def walk(o,role=None):
    global n
    if isinstance(o,dict):
        role=o.get('role',role)
        if 'data' in o and 'mimeType' in o and str(o['mimeType']).startswith('image'):
            im=Image.open(io.BytesIO(base64.b64decode(o['data'])))
            if role=='model' and not o.get('isThought'):
                f=f'{sys.argv[2]}{n}.png'; im.save(f); print(f,im.size,im.mode,role); n+=1
            else: print('skip',im.size,role)
            return
        for v in o.values(): walk(v,role)
    elif isinstance(o,list):
        for v in o: walk(v,role)
walk(d)
