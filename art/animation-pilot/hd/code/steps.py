"""steps.py <animal> [movement]: how much the picture changes from one frame to the next, as it plays -> spots a hop, a freeze or a bad loop"""
import sys,json,numpy as np
from PIL import Image
a=sys.argv[1]; D=f'/mnt/project-files/animation-pilot/hd/moves/{a}/'; J=json.load(open(D+a+'.json'))['moves']
def fr(m,n):
    j=J[m]; i=I.setdefault(m,Image.open(D+j['sheet']).convert('RGBA')); c=j['columns']; f=i.crop((n%c*j['w'],n//c*j['h'],n%c*j['w']+j['w'],n//c*j['h']+j['h'])); o=Image.new('RGBA',(1000,1000),(150,205,190,255)); o.alpha_composite(f,(int(500+j['x']),int(900+j['y']))); return np.asarray(o.convert('RGB').resize((310,310))).astype(np.int16)
I={}
if __name__=='__main__':
    b=fr('breathe',0) if 'breathe' in J else None
    for m in sys.argv[2:] or J:
        p=J[m]['play']; F=[fr(m,n) for n in p]; d=[float(np.abs(x-y).mean()) for x,y in zip(F,F[1:]+([F[0]] if J[m]['loop'] else []))]; 
        s=f' start {np.abs(F[0]-b).mean():.2f} end {np.abs(F[-1]-b).mean():.2f}' if b is not None else ''
        print(m,len(set(p)),'pictures',f'median step {np.median(d):.2f}, biggest',sorted([(round(x,1),i+1) for i,x in enumerate(d)],reverse=True)[:4],s)
