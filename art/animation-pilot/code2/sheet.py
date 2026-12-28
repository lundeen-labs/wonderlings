"""Cut a pose/prop sheet on a flat green or magenta ground into separate transparent pictures."""
import cv2,numpy as np,sys,os,json
from scipy import ndimage as ndi
R='/mnt/project-files/animation-pilot'
def key(im):
    b=np.median(np.r_[im[:12].reshape(-1,3),im[-12:].reshape(-1,3)],0); r,g,bl=im[...,0],im[...,1],im[...,2]
    if b[1]>200 and b[0]<150: k=g-np.maximum(r,bl); kb=b[1]-max(b[0],b[2]); mode='g'
    elif b[1]<120: k=np.minimum(r,bl)-g; kb=min(b[0],b[2])-b[1]; mode='m'
    else: k=(255-(255-im.min(2))*6).clip(0,255); k=np.where(im.max(2)-im.min(2)<14,k,0); kb=235; mode='w'
    return k/kb,b,mode
def cut(im):
    im=im.astype(np.float32); k,b,mode=key(im)
    if mode=='w':
        l,_=ndi.label(k>.55); ids=set(np.unique(np.r_[l[0],l[-1],l[:,0],l[:,-1]]))-{0}; bg=np.isin(l,list(ids))
    else:
        # flat ground, and its shaded version (a painted floor shadow keeps the ground's hue)
        mx=im.max(2)+1; ratio=k*(b.max()/mx); bg=(k>.55)|((ratio>.8)&(k>.3))
        l,n=ndi.label(bg); sz=ndi.sum(bg,l,range(1,n+1)); bg=np.isin(l,[i+1 for i,s in enumerate(sz) if s>25])
    d=ndi.distance_transform_edt(~bg); band=(d>0)&(d<=3.5)
    a=np.where(bg,0,1).astype(np.float32); a[band]=np.clip(1-k[band]*1.05,0,1); a[band]=np.minimum(a[band],np.clip(d[band]/1.6,0,1))
    if mode=='w': a[band]=np.clip((d[band]-.3)/1.6,0,1)
    rgb=im.copy(); 
    # take the ground colour out of the rim: borrow colour from just inside
    ins=(d>3.0)|((a>.97)&(k<.04)&~bg); idx=ndi.distance_transform_edt(~ins,return_distances=False,return_indices=True)
    m=~ins; near=rgb[idx[0],idx[1]]; 
    if mode=='g': sp=np.maximum(rgb[...,1]-np.maximum(rgb[...,0],rgb[...,2]),0)
    elif mode=='m': sp=np.maximum(np.minimum(rgb[...,0],rgb[...,2])-rgb[...,1],0)
    else: sp=np.zeros(k.shape)
    w=np.clip(sp/18,0,1)[...,None]*(m[...,None]); w=np.maximum(w,(a<.6)[...,None]*1.); rgb=rgb*(1-w)+near*w
    return np.dstack([rgb,a*255]).clip(0,255)
def parts(o,n,cols,minarea=300,merge=0):
    m=o[...,3]>90
    if merge: m=ndi.binary_dilation(m,iterations=merge)
    l,c=ndi.label(m); sl=ndi.find_objects(l); sz=ndi.sum(m,l,range(1,c+1)); top=np.argsort(-sz)[:n]
    H,W=m.shape; rows=-(-n//cols); out=[None]*n; res=[]
    for i in top:
        cy,cx=ndi.center_of_mass(l==i+1); res.append((cy,cx,i))
    res.sort(); 
    for r in range(rows):
        row=sorted(res[r*cols:(r+1)*cols],key=lambda t:t[1])
        for j,(cy,cx,i) in enumerate(row):
            s=sl[i]; y0,y1=max(s[0].start-4,0),s[0].stop+4; x0,x1=max(s[1].start-4,0),s[1].stop+4
            p=o[y0:y1,x0:x1].copy(); keep=ndi.binary_dilation(l[y0:y1,x0:x1]==i+1,iterations=3); p[~keep]=0; out[r*cols+j]=(p,x0,y0)
    return out
def save(p,a): cv2.imwrite(p,a[:,:,[2,1,0,3]].astype(np.uint8))
def poses(id,path,n=6,cols=3):
    im=cv2.imread(path)[:,:,::-1]; o=cut(im); ps=parts(o,n,cols); os.makedirs(f'{R}/cut/{id}',exist_ok=True); meta=[]
    for i,(p,x0,y0) in enumerate(ps):
        al=p[...,3]>128; ys=np.where(al.any(1))[0]; bot=ys.max(); top=ys.min(); f=al[int(bot-.10*(bot-top)):bot+1]; xs=np.where(f.any(0))[0]
        meta.append(dict(ax=float((xs.min()+xs.max())/2),ay=float(bot),h=int(bot-top),w=int(p.shape[1]))); save(f'{R}/cut/{id}/{i+1}.png',p)
    json.dump(meta,open(f'{R}/cut/{id}/meta.json','w')); return ps,meta
def preview(ids,path,cols=6,s=.5):
    rows=[]
    for id in ids:
        t=[]
        for i in range(6):
            c=np.full((int(440*s),int(460*s),3),(120,150,190),np.float32); a=cv2.imread(f'{R}/cut/{id}/{i+1}.png',-1).astype(np.float32); a=cv2.resize(a,None,fx=s,fy=s,interpolation=cv2.INTER_AREA); h,w=min(a.shape[0],c.shape[0]),min(a.shape[1],c.shape[1]); a=a[:h,:w]
            al=a[...,3:]/255; y=c.shape[0]-h; c[y:,:w]=a[...,:3]*al+c[y:,:w]*(1-al); c=c.astype(np.uint8).copy(); cv2.putText(c,f'{id} {i+1}',(3,12),0,.4,(0,0,0),1); t.append(c)
        rows.append(np.hstack(t))
    cv2.imwrite(path,np.vstack(rows))
if __name__=='__main__':
    import shutil
    for a in sys.argv[2:]:
        id,blob=a.split('='); import glob; f=glob.glob(f'/tmp/claude-tool-results/*/*{blob}.jpg')[0]; shutil.copy(f,f'{R}/sheets/{id}.jpg'); ps,m=poses(id,f); print(id,[(x['h'],x['w'],round(x['ax'])) for x in m])
    preview([a.split('=')[0] for a in sys.argv[2:]],sys.argv[1])
