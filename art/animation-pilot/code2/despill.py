"""Take leftover green or magenta ground out of the dark outline (run once per picture)."""
import cv2,numpy as np,glob,os,sys
from scipy import ndimage as ndi
R='/mnt/project-files/animation-pilot/cut'; B='/tmp/w2/cutbk'
SKIP=('curtain','planet','comet','moonflower','starplank','bubble','num','card','slot','string','ring','rug','ramp','dune','slide','tongue','bread')
def fix(p):
    a=cv2.imread(p,-1).astype(np.float32); al=a[...,3]; P=cv2.copyMakeBorder((al>40).astype(np.uint8),1,1,1,1,cv2.BORDER_CONSTANT,value=0); d=ndi.distance_transform_edt(P)[1:-1,1:-1]; b,g,r=a[...,0],a[...,1],a[...,2]; w=np.clip((8-d)/2.5,0,1)*(d>0); lum=(r+g+b)/3; dk=np.clip((150-lum)/40,0,1)
    # clear spill in the rim
    s=np.clip(np.minimum(r,b)-g-8,0,None)*np.maximum(dk,(d<3.2)*1.)*w; r-=s*.8; b-=s*.92; g+=s*.28
    s=np.clip(g-np.maximum(r,b)-4,0,None)*np.maximum(dk*.9,(d<2.6)*1.)*w; g-=s
    # olive outline back to brown
    t=np.clip(g-(.62*r+.30*b+6),0,None)*dk*w; g-=t*.85
    if 'crystals' in p: # the violet halo is leftover ground
        v=(np.minimum(a[...,0],a[...,2])-a[...,1]>28)&(d<22); l,n=ndi.label(v); sz=ndi.sum(v,l,range(1,n+1)); al[np.isin(l,[i+1 for i,q in enumerate(sz) if q>200])]=0
    G=cv2.GaussianBlur(cv2.copyMakeBorder(al,3,3,3,3,cv2.BORDER_CONSTANT,value=0),(0,0),1.0)[3:-3,3:-3]/255; u=np.clip((G-.42)/.5,0,1); a[...,3]=np.minimum(al,u*u*(3-2*u)*255)
    a[...,0],a[...,1],a[...,2]=b,g,r; return a.clip(0,255).astype(np.uint8)
if __name__=='__main__':
    n=0
    for p in glob.glob(B+'/*/*.png'):
        q=p.replace(B,R); k=os.path.basename(p)
        if '/props/' in p and k.startswith(SKIP): continue
        cv2.imwrite(q,fix(p)); n+=1
    print(n)
