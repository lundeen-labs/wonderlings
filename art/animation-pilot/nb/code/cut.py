"""cut.py <raw.png> <n> : keys the flat green, splits an n x n sheet into aligned RGBA frames -> list of arrays.
Frames keep their cell position (the model draws on a common ground line), cells are found by connected parts
so a prop that leans over a cell edge stays with its own animal."""
import sys,cv2,numpy as np
def key(im,bg=None):
    """bg is read from the corner: flat green or flat magenta."""
    f=im.astype(np.float32); r,g,b=f[...,2],f[...,1],f[...,0]
    if bg is None: bg=(255,0,255) if im[2,2,1]<100 else (0,255,0)
    ex=np.clip(np.minimum(r,b)-g if bg[1]==0 else g-np.maximum(r,b),0,255); a=1-ex/255.
    near=cv2.dilate((ex>190).astype(np.uint8),np.ones((7,7)))>0      # only pixels beside the background can be see-through
    a=np.where(near&(ex>=18),np.clip((a-.06)/.90,0,1),1)
    aa=np.maximum(a,.02)[...,None]; out=np.clip((f-np.array(bg,np.float32)*(1-aa))/aa,0,255); edge=a<.995
    if bg[1]==255: out[...,1]=np.where(edge,np.minimum(out[...,1],np.maximum(out[...,0],out[...,2])),out[...,1])
    else:
        for c in (0,2): out[...,c]=np.where(edge,np.minimum(out[...,c],out[...,1]+70),out[...,c])
    return np.dstack([out,a*255]).astype(np.uint8)
def split(rgba,n):
    H,W=rgba.shape[:2]; ch,cw=H/n,W/n; al=(rgba[...,3]>40).astype(np.uint8)
    k,lab,st,ce=cv2.connectedComponentsWithStats(al,connectivity=8)
    cell={}
    for i in range(1,k):
        if st[i,4]<12: continue
        cell[i]=(min(n-1,int(ce[i][1]//ch)),min(n-1,int(ce[i][0]//cw)))
    P=int(cw*.18); fr=[]
    grow=cv2.dilate(lab.astype(np.float32),np.ones((3,3))).astype(int)
    for y in range(n):
        for x in range(n):
            ids=[i for i,c in cell.items() if c==(y,x)]
            m=np.isin(lab,ids)|(np.isin(grow,ids)&(lab==0))
            x0,y0=int(round(x*cw))-P,int(round(y*ch))-P; S=int(round(cw))+2*P
            c=np.zeros((S,S,4),np.uint8)
            sx0,sy0=max(0,x0),max(0,y0); sx1,sy1=min(W,x0+S),min(H,y0+S)
            sub=rgba[sy0:sy1,sx0:sx1].copy(); sub[~m[sy0:sy1,sx0:sx1]]=0
            c[sy0-y0:sy1-y0,sx0-x0:sx1-x0]=sub; fr.append(c)
    return fr
if __name__=='__main__':
    im=cv2.imread(sys.argv[1]); n=int(sys.argv[2]); F=split(key(im),n)
    S=F[0].shape[0]; o=np.full((S*2,S*((n*n+1)//2),3),(200,120,60),np.uint8)
    for i,f in enumerate(F):
        a=f[...,3:]/255.; y,x=(i//((n*n+1)//2))*S,(i%((n*n+1)//2))*S
        o[y:y+S,x:x+S]=(o[y:y+S,x:x+S]*(1-a)+f[...,:3]*a).astype(np.uint8)
    cv2.imwrite(sys.argv[3],cv2.resize(o,None,fx=min(1,2000/o.shape[1]),fy=min(1,2000/o.shape[1]),interpolation=cv2.INTER_AREA))
    for i,f in enumerate(F):
        ys,xs=np.where(f[...,3]>40); print(i+1,xs.min(),xs.max(),ys.min(),ys.max(),end=' | ')
