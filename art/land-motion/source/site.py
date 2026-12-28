"""Assemble the review page: python3 site.py"""
import json,shutil,os,sys
from PIL import Image
sys.path.insert(0,'/home/user/lm'); from notes import LANDS
S='/home/user/lm/site'; os.makedirs(S,exist_ok=True); out=[]
for l in LANDS:
    d=f'/home/user/lm/out/{l["id"]}'
    if not os.path.exists(d+'/land.json'): continue
    t=f'{S}/lands/{l["id"]}'; os.makedirs(t,exist_ok=True)
    for f in ('plate.webp','mask.png','wave1.png','wave2.png','sway.png','atlas.webp','land.json'): shutil.copy(f'{d}/{f}',t)
    m=Image.open(f'/home/user/up/{l.get("map",l["id"])}.png').convert('RGB'); m.save(f'{t}/map.webp',quality=86,method=6); m.resize((400,223),Image.LANCZOS).save(f'{t}/thumb.webp',quality=82)
    out.append(dict(id=l['id'],name=l['name'],note=l['note'],close=l['close']))
for f in ('core.js','engine.js'): shutil.copy(f'/home/user/lm/{f}',S)
open(f'{S}/index.html','w').write(open('/home/user/lm/page.html').read().replace('/*LANDS*/[]',json.dumps(out,ensure_ascii=False)))
print(len(out),'lands')
