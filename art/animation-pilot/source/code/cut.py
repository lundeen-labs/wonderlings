import cv2, numpy as np, sys
from scipy import ndimage as ndi
def cutout(path, seeds=(), thr=236, scale=1.0, holes_min=None):
    im=cv2.imread(path)[:,:,::-1].astype(np.float32)
    mn=im.min(2); sat=im.max(2)-mn
    near=(mn>=thr)&(sat<14)
    lab,n=ndi.label(near)
    h,w=near.shape
    bg=np.zeros_like(near)
    ids=set(np.unique(np.r_[lab[0],lab[-1],lab[:,0],lab[:,-1]]))-{0}
    for (x,y) in seeds:
        if lab[y,x]: ids.add(lab[y,x])
        else: print('seed not white',path,x,y,im[y,x])
    bg=np.isin(lab,list(ids))
    # drop specks: keep only big foreground pieces
    fg=~bg
    # soft edge: within 3px of bg, alpha from darkness against white
    dist=ndi.distance_transform_edt(fg)
    band=(dist>0)&(dist<=3.2)
    # local outline colour: darkest neighbourhood colour
    k=7
    dark=ndi.minimum_filter(mn,size=k)
    a=np.ones((h,w),np.float32); a[bg]=0
    aa=np.clip((255-mn)/np.maximum(255-dark,1),0,1)
    a[band]=np.maximum(aa[band],np.clip((dist[band]-1.2)/2,0,1))
    # un-mix white
    rgb=im.copy()
    m=band&(a>0.02)
    rgb[m]=np.clip((im[m]-255*(1-a[m][:,None]))/a[m][:,None],0,255)
    # keep only large components
    l2,n2=ndi.label(a>0.3); 
    sz=ndi.sum(np.ones_like(a),l2,range(1,n2+1))
    keep=np.isin(l2,[i+1 for i,s in enumerate(sz) if s>(holes_min or 400)])
    keep=ndi.binary_dilation(keep,iterations=2)
    a[~keep]=0
    out=np.dstack([rgb,a*255])
    # bleed colour outward so scaling never picks up white
    solid=a>0.5
    idx=ndi.distance_transform_edt(~solid,return_distances=False,return_indices=True)
    out[...,:3][~solid]=out[...,:3][idx[0],idx[1]][~solid]
    return out.astype(np.uint8)
def save(p,a): cv2.imwrite(p,a[:,:,[2,1,0,3]])
def over(bgcol,a):
    al=a[...,3:4]/255.; return (a[...,:3]*al+np.array(bgcol)*(1-al)).astype(np.uint8)
