"""page2.py: the gallery of new paintings on "All 67 animals moving": s/g/<id>/*.webp, 574 px per 820, only the movements that need no choice between methods"""
import os,json,sys
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
HERE=os.path.dirname(os.path.abspath(__file__)); HD=os.path.dirname(HERE); O='/home/user/m'; K=.7
sys.path.insert(0,HERE); import ledger; ST=ledger.status()
def one(a):
    J=json.load(open(f'{HD}/moves/{a}/{a}.json'))['moves']; D={}
    for m in('breathe','blink','talk')+(('tap',) if 'tap' in J and ST.get(a+'-tap')=='checked' else ()):
        j=J[m]; im=Image.open(f"{HD}/moves/{a}/{j['sheet']}").convert('RGBA'); c=j['columns']; w,h=round(j['w']*K),round(j['h']*K); rows=im.height//j['h']; dst=f"{O}/s/g/{a}/{j['sheet']}"; os.makedirs(os.path.dirname(dst),exist_ok=True)
        at=Image.new('RGBA',(c*w,rows*h))
        for n in range(j['count']): x,y=n%c,n//c; at.paste(im.crop((x*j['w'],y*j['h'],(x+1)*j['w'],(y+1)*j['h'])).resize((w,h),Image.LANCZOS),(x*w,y*h))
        at.save(dst,quality=64 if m=='breathe' else 78,alpha_quality=80 if m=='breathe' else 88,method=6 if m=='breathe' else 4); D[m]=[j['sheet'],c,w,h,round(j['x']*K,1),round(j['y']*K,1),j['play'],int(j['loop']),j['count']]
    return a,D
def build(ids):
    with ThreadPoolExecutor(4) as e: return dict(e.map(one,ids))
if __name__=='__main__':
    p=O+'/gallery.json'; G=json.load(open(p)) if os.path.exists(p) else {}; G.update(build(sys.argv[1:])); json.dump(G,open(p,'w'),separators=(',',':')); print(len(G))
