import json,sys,os; sys.path.insert(0,'/mnt/project-files/animation-pilot/hd/code'); import page2
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
G=json.load(open('/home/user/m/gallery.json')); HD=page2.HD; K=.7
def f(a):
    j=json.load(open(f'{HD}/moves/{a}/{a}.json'))['moves']['breathe']; im=Image.open(f"{HD}/moves/{a}/{j['sheet']}").convert('RGBA'); c=j['columns']; w,h=round(j['w']*K),round(j['h']*K); rows=im.height//j['h']; at=Image.new('RGBA',(c*w,rows*h))
    for n in range(j['count']): x,y=n%c,n//c; at.paste(im.crop((x*j['w'],y*j['h'],(x+1)*j['w'],(y+1)*j['h'])).resize((w,h),Image.LANCZOS),(x*w,y*h))
    d=f"/home/user/m/s/g/{a}/{j['sheet']}"; at.save(d,quality=64,alpha_quality=80,method=6); return os.path.getsize(d)
with ProcessPoolExecutor(4) as e: print(sum(e.map(f,G))/2**20)
