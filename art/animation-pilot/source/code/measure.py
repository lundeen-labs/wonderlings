import cv2,numpy as np,glob,os
R='/home/claude/lundeen-labs/wonderlings/public/sprites/'
def med(path):
    a=cv2.imread(path,-1)
    if a.shape[2]==3: a=np.dstack([a,np.full(a.shape[:2],255,np.uint8)])
    hsv=cv2.cvtColor(a[...,:3],cv2.COLOR_BGR2HSV); lab=cv2.cvtColor((a[...,:3]/255.).astype(np.float32),cv2.COLOR_BGR2LAB)
    return a,hsv,lab
def fur(path,lo,hi,smin):
    a,h,l=med(path); m=(a[...,3]>250)&(h[...,0]>=lo)&(h[...,0]<=hi)&(h[...,1]>smin)&(h[...,2]>60)
    return np.median(l[m],0)
for name,lo,hi,sm,cl in [('atlas',120,155,70,['neutral','wide','thump','up','look','thumb','happy']),('beaker',5,16,190,['neutral','hands','lup','rup'])]:
    base=fur(R+name+'/idle_01.webp',lo,hi,sm)
    ex=[fur(p,lo,hi,sm) for p in sorted(glob.glob(R+name+'/*.webp'))]
    de=np.array([np.linalg.norm(e-base) for e in ex]); 
    c=[fur(f'/tmp/w/cut/{name}_{p}.png',lo,hi,sm) for p in cl]; d1=np.array([np.linalg.norm(e-base) for e in c]); d2=np.array([np.linalg.norm(e-c[0]) for e in c[1:]])
    print(name,'existing PC frames vs base: median dE %.1f max %.1f'%(np.median(de[de>0]) if (de>0).any() else 0,de.max()),'| cloud poses vs game sprite: median %.1f max %.1f'%(np.median(d1),d1.max()),'| cloud poses vs each other: max %.1f'%d2.max())
b=cv2.imread('/tmp/w/luna/base.jpg').astype(int)
for n in ['blink','look','notail']:
    i=cv2.imread(f'/tmp/w/luna/{n}.jpg').astype(int); d=np.abs(i-b).max(2); print('luna',n,'outside the edited area, mean diff /255: %.2f'%d[620:890,300:640].mean(), 'pixels >40: %.2f%%'%(100*(d[620:890,300:640]>40).mean()))
