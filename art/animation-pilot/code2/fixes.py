"""Repairs to cut pictures: a parrot-perch for the toucan, the yak's mitten, and the first three animals' old poses."""
import cv2,numpy as np,json,os
from scipy import ndimage as ndi
R='/mnt/project-files/animation-pilot'; r=lambda p:cv2.imread(f'{R}/cut/{p}.png',-1); w=lambda p,a:cv2.imwrite(f'{R}/cut/{p}.png',a)
def over(d,s,x,y):
    H,W=d.shape[:2]; s=s[:H-y,:W-x]; h,ww=s.shape[:2]; a=s[...,3:]/255.; q=d[y:y+h,x:x+ww].astype(float); da=q[...,3:]/255.; oa=a+da*(1-a); c=(s[...,:3]*a+q[...,:3]*da*(1-a))/np.maximum(oa,1e-6); d[y:y+h,x:x+ww]=np.dstack([c,oa*255]).round().clip(0,255).astype(np.uint8)
def meta(id,upd=None):
    p=f'{R}/cut/{id}/meta.json'; M=[]
    for i in range(1,99):
        a=r(f'{id}/{i}') if os.path.exists(f'{R}/cut/{id}/{i}.png') else None
        if a is None: break
        al=a[...,3]>128; ys=np.where(al.any(1))[0]; b,t=ys.max(),ys.min(); xs=np.where(al[int(b-.1*(b-t)):b+1].any(0))[0]; M.append(dict(ax=float(xs.min()+xs.max())/2,ay=float(b),h=int(b-t),w=a.shape[1]))
    for i,u in (upd or {}).items(): M[i-1].update(u)
    json.dump(M,open(p,'w')); return M
def palette():
    for i in range(1,7): # leftover pink ground
        a=r(f'palette/{i}'); b,g,rr=[a[...,k].astype(int) for k in range(3)]; m=(np.minimum(rr,b)-g>60)&(rr>205)&(b>205); 
        l,n=ndi.label(m); sz=ndi.sum(m,l,range(1,n+1)); 
        for j,s in enumerate(sz):
            if s>120: a[ndi.binary_dilation(l==j+1,iterations=2)]=0
        w(f'palette/{i}',a)
    p1,p2=r('palette/1'),r('palette/2'); x0,y0=60,20
    # blink: take the eye patch from pose 2 at the matching place
    t=p1[90:180,170:260,:3]; q=cv2.matchTemplate(p2[...,:3],t,cv2.TM_CCOEFF_NORMED); _,sc,_,(mx,my)=cv2.minMaxLoc(q); dx,dy=mx-170,my-90; print('blink shift',dx,dy,round(sc,3))
    n=p1.copy(); m=np.zeros(p1.shape[:2],np.float32); cv2.ellipse(m,(76,86),(40,44),0,0,360,1,-1); m=cv2.GaussianBlur(m,(0,0),2.5)[...,None]; M=np.float32([[1,0,-dx],[0,1,-dy]]); s=cv2.warpAffine(p2,M,(p1.shape[1],p1.shape[0])); n=(n*(1-m)+s*m).astype(np.uint8); n[...,3]=p1[...,3]; w('palette/2',n)
    # perch on its own
    o=np.zeros((100,320,4),np.uint8); yb=180; L=p1[yb+34:yb+134,0:86].copy(); Rr=p1[yb+34:yb+134,186:p1.shape[1]].copy(); g=(L[...,0].astype(int)>L[...,2].astype(int)+12); L[g]=0; L[84:,60:]=0
    for q in (L,Rr):
        l,n=ndi.label(q[...,3]>60); sz=ndi.sum(q[...,3]>60,l,range(1,n+1))
        for j,z in enumerate(sz):
            if z<250: q[l==j+1]=0
    o[:,:86]=L; o[:,186:186+Rr.shape[1]]=Rr; k=np.zeros((400,1280,4),np.uint8); up=[(70,51),(110,53),(150,53),(196,49)]; dn=[(196,67),(150,73),(110,77),(70,78)]
    cv2.fillPoly(k,[np.int32([(x*4,y*4) for x,y in up+dn])],(38,24,44,255)); cv2.fillPoly(k,[np.int32([(x*4,(y+3)*4) for x,y in up]+[(x*4,(y-3)*4) for x,y in dn])],(62,58,104,255)); cv2.fillPoly(k,[np.int32([(x*4,(y+4)*4) for x,y in up]+[(x*4,(y+10)*4) for x,y in up[::-1]])],(84,88,140,255)); k=cv2.resize(k,(320,100),interpolation=cv2.INTER_AREA); over(k,o,0,0); cv2.imwrite(f'{R}/cut/props/perch.png',k)
    for i in (3,5,6):
        a=r(f'palette/{i}'); a=cv2.copyMakeBorder(a,6,50,40,40,cv2.BORDER_CONSTANT,value=(0,0,0,0)); al=a[...,3]>128; ys=np.where(al.any(1))[0]; b=ys.max(); xs=np.where(al[int(b-25):b+1].any(0))[0]; cx=int((xs.min()+xs.max())/2)
        d=np.zeros_like(a); over(d,k,max(cx-137,0),b-66); over(d,a,0,0); w(f'palette/{i}',d)
def yuki():
    p=r('yuki/1'); b,g,rr=[p[...,k].astype(int) for k in range(3)]; m=(rr>150)&(rr-b>60)&(rr-g<95)&(g-b>35); m[:,:250]=0; m[:40]=0; 
    m[:97]&=True; l,n=ndi.label(ndi.binary_dilation(m,iterations=2)); mm=ndi.binary_dilation(m[...],iterations=2); mm=ndi.binary_fill_holes(mm); mm[:42]=0; 
    c=p.copy(); c[~mm]=0; ys,xs=np.where(mm); print('mitten',xs.min(),xs.max(),ys.min(),ys.max()); c=c[ys.min():ys.max()+1,xs.min():xs.max()+1]; cv2.imwrite('/tmp/w2/mit.png',c); hx,hy=xs.min(),ys.min()
    for i,(tx,ty) in {3:(250,64),4:(233,38),5:(224,80),6:(243,72)}.items():
        a=r(f'yuki/{i}')
        if i==4: a[195:,284:]=0
        a=cv2.copyMakeBorder(a,0,0,0,40,cv2.BORDER_CONSTANT,value=(0,0,0,0)); over(a,c,tx,ty); w(f'yuki/{i}',a)
def old():
    def go(id,L,z):
        os.makedirs(f'{R}/cut/{id}',exist_ok=True)
        for i,n in enumerate(L):
            a=cv2.imread(f'{R}/source/cut/{n}.png',-1); ys,xs=np.where(a[...,3]>20); a=a[ys.min():ys.max()+1,xs.min():xs.max()+1].astype(np.float32); a[...,:3]*=a[...,3:]/255; a=cv2.resize(a,None,fx=z,fy=z,interpolation=cv2.INTER_AREA); a[...,:3]=a[...,:3]*255/np.maximum(a[...,3:],1); a=cv2.copyMakeBorder(a,3,3,3,3,cv2.BORDER_CONSTANT,value=(0,0,0,0)); w(f'{id}/{i+1}',a.clip(0,255).astype(np.uint8))
        print(id,meta(id))
    go('atlas',['atlas_neutral','atlas_happy','atlas_look','atlas_thumb','atlas_wide','atlas_up'],.68); go('beaker',['beaker_neutral','beaker_neutral','beaker_hands','beaker_lup','beaker_rup'],.75); go('luna',['luna_base','luna_blink','luna_look','luna_paw'],.52)
if __name__=='__main__':
    import subprocess; subprocess.run(['python3','cut12.py']) if False else None
    palette(); yuki(); old(); print(meta('palette')); print(meta('yuki')); import sheet; sheet.preview(['palette','yuki'],'/tmp/w2/f.jpg',s=.8)
