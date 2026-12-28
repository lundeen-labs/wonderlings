import cv2, numpy as np, math, sys
sys.path.insert(0,'/tmp/w/src')
C='/tmp/w/cut/'
def load(p):
    a=cv2.imread(C+p+'.png',-1).astype(np.float32); return prem(a[:,:,[2,1,0,3]]/255.)
def prem(a): b=a.copy(); b[...,:3]*=b[...,3:]; return b
def shift(a,dx,dy):
    M=np.float32([[1,0,dx],[0,1,dy]]); return cv2.warpAffine(a,M,(a.shape[1],a.shape[0]),flags=cv2.INTER_CUBIC if dx%1 or dy%1 else cv2.INTER_NEAREST)
def smooth(t): t=np.clip(t,0,1); return t*t*(3-2*t)
def ease(t): return float(smooth(t))
def back(t,s=1.7): t=min(max(t,0),1)-1; return t*t*((s+1)*t+s)+1
def seg(f,a,b): return min(max((f-a)/(b-a),0),1)
def ellipse(shape,cx,cy,rx,ry,feather):
    y,x=np.mgrid[:shape[0],:shape[1]].astype(np.float32); d=np.sqrt(((x-cx)/rx)**2+((y-cy)/ry)**2)
    return np.clip((1-d)*min(rx,ry)/feather+0.5,0,1)[...,None]
def over(dst,src):  # premultiplied
    return src+dst*(1-src[...,3:])
def mix(a,b,m): return a*(1-m)+b*m
def poly(shape,pts,feather=1.5):
    m=np.zeros(shape[:2],np.uint8); cv2.fillPoly(m,[np.int32(pts)],255); return cv2.GaussianBlur(m,(0,0),feather).astype(np.float32)[...,None]/255
def puppet(img,cx,foot,neck,sq=1,lean=0,hr=0,hdx=0,hdy=0,bumps=(),nw=36,rots=()):
    h,w=img.shape[:2]; y,x=np.mgrid[:h,:w].astype(np.float32)
    sx=1/math.sqrt(sq)
    Y=foot+(y-foot)/sq; X=cx+(x-cx)/sx - lean*(foot-Y)/400
    wt=smooth((neck+nw-Y)/(2*nw)).astype(np.float32)
    a=math.radians(hr)*wt; px,py=cx,neck+10
    dx=X-px-hdx*wt; dy=Y-py-hdy*wt
    X2=px+np.cos(a)*dx+np.sin(a)*dy; Y2=py-np.sin(a)*dx+np.cos(a)*dy
    for (bx,by,r,ddx,ddy) in bumps:
        g=np.exp(-((X2-bx)**2+(Y2-by)**2)/(2*r*r)); X2=X2-ddx*g; Y2=Y2-ddy*g
    for (rx,ry,ang,wm) in rots: # weighted rotation field (wm: map of weights)
        W=cv2.remap(wm,X2,Y2,cv2.INTER_LINEAR); A=np.radians(ang)*W; ddx=X2-rx; ddy=Y2-ry
        X2=rx+np.cos(A)*ddx+np.sin(A)*ddy; Y2=ry-np.sin(A)*ddx+np.cos(A)*ddy
    return cv2.remap(img,X2.astype(np.float32),Y2.astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_CONSTANT,borderValue=(0,0,0,0)).clip(0,1)
def place(canvas,img,x,y,s=1,rot=0,anchor=(.5,.5),sx=1,sy=1,alpha=1):
    """draw img (premult) with its anchor at canvas (x,y)"""
    h,w=img.shape[:2]; ax,ay=anchor[0]*w,anchor[1]*h; r=math.radians(rot); c,si=math.cos(r),math.sin(r)
    A=np.array([[c*s*sx,-si*s*sy],[si*s*sx,c*s*sy]]); t=np.array([x,y])-A@np.array([ax,ay])
    src=img
    if s<0.6: # antialias
        k=max(0.3,(1/s-1)*0.45); src=cv2.GaussianBlur(img,(0,0),k)
    o=cv2.warpAffine(src,np.float32(np.c_[A,t]),(canvas.shape[1],canvas.shape[0]),flags=cv2.INTER_LINEAR).clip(0,1)
    return over(canvas,o*alpha)
def ring(canvas,x,y,r,th,col,alpha):
    h,w=canvas.shape[:2]; yy,xx=np.mgrid[:h,:w].astype(np.float32); d=np.sqrt((xx-x)**2+(yy-y)**2)
    m=np.clip(th/2+.7-abs(d-r),0,1)*alpha; return over(canvas,np.dstack([m*col[0],m*col[1],m*col[2],m]))
def star(canvas,x,y,r,col,alpha,rot=0,outline=(.55,.33,.08)):
    if r<1 or alpha<=0: return canvas
    S=4; n=int(r*2.6)+6; im=np.zeros((n*S,n*S),np.uint8); im2=im.copy()
    def pts(R): 
        p=[]
        for i in range(8):
            q=R if i%2==0 else R*.36; a=math.radians(rot+i*45); p.append([n*S/2+math.cos(a)*q*S,n*S/2+math.sin(a)*q*S])
        return np.int32(p)
    cv2.fillPoly(im,[pts(r+2.2)],255); cv2.fillPoly(im2,[pts(r)],255)
    a=cv2.resize(im,(n,n),interpolation=cv2.INTER_AREA)/255.; b=cv2.resize(im2,(n,n),interpolation=cv2.INTER_AREA)/255.
    c=np.dstack([outline[k]*(a-b).clip(0)+col[k]*b for k in range(3)]+[np.maximum(a,b)]).astype(np.float32)
    return place(canvas,c,x,y,alpha=alpha)
def heart(canvas,x,y,r,alpha,col=(1,.45,.6)):
    S=4;n=int(r*2.6)+8; t=np.linspace(0,2*np.pi,60)
    hx=16*np.sin(t)**3; hy=-(13*np.cos(t)-5*np.cos(2*t)-2*np.cos(3*t)-np.cos(4*t))
    def m(R): 
        im=np.zeros((n*S,n*S),np.uint8); cv2.fillPoly(im,[np.int32(np.c_[n*S/2+hx/16*R*S,n*S/2+hy/16*R*S])],255); return cv2.resize(im,(n,n),interpolation=cv2.INTER_AREA)/255.
    a=m(r+2.5); b=m(r); o=(.42,.12,.2)
    c=np.dstack([o[k]*(a-b).clip(0)+col[k]*b for k in range(3)]+[np.maximum(a,b)]).astype(np.float32)
    c[int(n*.3):int(n*.42),int(n*.28):int(n*.42)]+=0
    return place(canvas,c,x,y,alpha=alpha)
def crop(a,pad=2):
    ys,xs=np.where(a[...,3]>.02); return a[max(ys.min()-pad,0):ys.max()+pad+1,max(xs.min()-pad,0):xs.max()+pad+1]
def to8(c):
    a=c[...,3:]; rgb=np.where(a>1e-3,c[...,:3]/np.maximum(a,1e-3),0); return (np.dstack([rgb,a]).clip(0,1)*255+.5).astype(np.uint8)
def save_set(name,frames,fps,out):
    from PIL import Image
    import os
    os.makedirs(out,exist_ok=True); im=[Image.fromarray(f,'RGBA') for f in frames]
    im[0].save(f'{out}/{name}.webp',save_all=True,append_images=im[1:],duration=[round(1000*(i+1)/fps)-round(1000*i/fps) for i in range(len(im))],loop=0,quality=82,method=3,minimize_size=False,kmax=1)
    return os.path.getsize(f'{out}/{name}.webp')
def contact(frames,step,cols,path,bg=(214,232,240),scale=.4):
    t=[]
    for i in range(0,len(frames),step):
        f=frames[i].astype(np.float32); a=f[...,3:]/255; g=f[...,:3]*a+np.array(bg)*(1-a); g=cv2.resize(g,None,fx=scale,fy=scale,interpolation=cv2.INTER_AREA)
        g=np.ascontiguousarray(g.astype(np.uint8)); cv2.putText(g,str(i),(4,14),0,.45,(0,0,0),1); g[-1]=150; g[:,-1]=150; t.append(g)
    while len(t)%cols: t.append(np.full_like(t[0],255))
    cv2.imwrite(path,np.vstack([np.hstack(t[i:i+cols]) for i in range(0,len(t),cols)])[:,:,::-1])
