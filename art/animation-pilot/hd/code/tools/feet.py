import sys,json,os; sys.path.insert(0,'/mnt/project-files/animation-pilot/hd/code')
import numpy as np; from PIL import Image
HD='/mnt/project-files/animation-pilot/hd'
for a in sorted(os.listdir(HD+'/moves')):
    p=f'{HD}/moves/{a}/{a}.json'
    if not os.path.exists(p): continue
    j=json.load(open(p))['moves'].get('tap')
    if not j: continue
    s=np.array(Image.open(f'{HD}/moves/{a}/'+j['sheet']).convert('RGBA'))[...,3]; c=j['columns']; b=[]
    for k in range(j['count']): f=s[k//c*j['h']:k//c*j['h']+j['h'],k%c*j['w']:k%c*j['w']+j['w']]; b.append(np.where((f>60).sum(1)>3)[0].max())
    b=np.array(b)-b[0]
    if b.min()<-10 or b.max()>10: print(a,b.min(),b.max(),[i+1 for i in range(len(b)) if abs(b[i])>10])
