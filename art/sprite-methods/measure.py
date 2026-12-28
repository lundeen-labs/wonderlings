import numpy as np,json,subprocess
from PIL import Image
J=json.load(open('/mnt/project-files/animation-pilot/hd/moves/beaker/beaker.json'))['moves']
def cur(n):
    m=J[n];im=np.asarray(Image.open(f'mv/{n}.webp').convert('RGBA'));c=m['columns'];o=[]
    for i in m['play']:
        x=(i%c)*m['w'];y=(i//c)*m['h'];C=np.zeros((700,700,4),np.uint8);X=round(300+m['x']);Y=round(640+m['y']);C[Y:Y+m['h'],X:X+m['w']]=im[y:y+m['h'],x:x+m['w']];o.append(C)
    return np.stack(o)
def rig(s):
    subprocess.run(['node','render.js',json.dumps(s),'m.raw'],check=True);return np.fromfile('m.raw',np.uint8).reshape(-1,700,700,4)
def steps(a):
    p=[f[...,:3].astype(np.float32)*(f[...,3:]/255.)+200*(1-f[...,3:]/255.) for f in a]
    return np.array([np.abs(p[i+1]-p[i]).mean() for i in range(len(p)-1)])
def orange(a): # fur colour drift on the forehead tuft/fur: median colour of orange pixels
    r=[]
    for f in a:
        q=f[f[...,3]>250][:,:3].astype(int);k=(q[:,0]>200)&(q[:,1]>70)&(q[:,1]<140)&(q[:,2]<60);r.append(np.median(q[k],0))
    r=np.array(r);return np.abs(r-np.median(r,0)).max()
S={'wave':dict(sec=2.4,do=[[0,'play','wave']]),'tap':dict(sec=1.5,do=[[0,'play','tap']])}
for lab,n,k in(('welcome','welcome','wave'),('tap','tap','tap'),('jump','jump','tap')):
    c=steps(cur(n)); r30=steps(rig({**S[k],'fps':30}));r60=steps(rig({**S[k],'fps':60}))
    f=lambda s:f'typical {np.median(s[s>0]):.2f} biggest {s.max():.2f} ratio {s.max()/np.median(s[s>0]):.1f} still {int((s==0).sum())}'
    print(lab,'NOW30',f(c),'| RIG30',f(r30),'| RIG60',f(r60)); print('colour',orange(cur(n)),orange(rig({**S[k],'fps':30})))
