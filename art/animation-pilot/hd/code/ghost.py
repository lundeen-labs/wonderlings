"""ghost.py [animal ...]: finds see-through edges (a doubled outline) in the finished pictures of a movement. It lists pictures to look at, it does not judge."""
import json,os,sys
import numpy as np; from PIL import Image
from concurrent.futures import ProcessPoolExecutor
M=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/moves'
def one(t):
    a,m=t; j=json.load(open(f'{M}/{a}/{a}.json'))['moves'][m]; s=np.array(Image.open(f'{M}/{a}/'+j['sheet']).convert('RGBA'))[...,3]; c=j['columns']; b=[]
    for k in range(j['count']): f=s[k//c*j['h']:k//c*j['h']+j['h'],k%c*j['w']:k%c*j['w']+j['w']]; b.append(((f>30)&(f<215)).sum()/max(1,(f>215).sum())**.5)
    b=np.array(b); med=np.median(b); return a,m,[(i+1,round(float(x/med),1)) for i,x in enumerate(b) if x>med*1.6]
if __name__=='__main__':
    A=sys.argv[1:] or sorted(os.listdir(M)); T=[(a,m) for a in A if os.path.exists(f'{M}/{a}/{a}.json') for m in json.load(open(f'{M}/{a}/{a}.json'))['moves'] if m!='idle']
    with ProcessPoolExecutor(4) as p:
        for a,m,x in p.map(one,T):
            if x: print(a,m,x)
