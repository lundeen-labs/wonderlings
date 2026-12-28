"""hd.py: cuts a 4096 sheet into 25 aligned frames and makes game files.
frames(path) -> list of 25 RGBA premultiplied arrays, each S x S (S = cell + margin), feet on one line."""
import sys,os,json,math,cv2,numpy as np
from PIL import Image
HD='/mnt/project-files/animation-pilot/hd'
def load(p):
    a=np.array(Image.open(p).convert('RGBA')).astype(np.float32); al=a[...,3:]; al=np.where(al<10,0,al)     # faint specks go
    return np.dstack([a[...,:3]*al/255,al])
def frames(p,n=5,out=640):
    im=load(p); H=im.shape[0]; c=H/n; m=(im[...,3]>60).astype(np.uint8)
    k,lab,st,ce=cv2.connectedComponentsWithStats(m,connectivity=8); own=np.zeros(k,int)-1
    big=[i for i in range(1,k) if st[i,4]>c*c*.02]
    for i in range(1,k):
        if st[i,4]<30: continue                                     # dust
        y,x=int(ce[i][1]//c),int(ce[i][0]//c); own[i]=min(n-1,y)*n+min(n-1,x)
    info=[]; fr=[]; P=int(c*.14); S=int(round(c))+2*P
    g=cv2.dilate(lab.astype(np.float32),np.ones((5,5))).astype(int)
    for q in range(n*n):
        y,x=divmod(q,n); ids=[i for i in range(1,k) if own[i]==q]; mask=np.isin(lab,ids)|((lab==0)&np.isin(g,ids))
        x0,y0=int(round(x*c))-P,int(round(y*c))-P; o=np.zeros((S,S,4),np.float32)
        a,b,d,e=max(0,x0),max(0,y0),min(H,x0+S),min(H,y0+S); sub=im[b:e,a:d]*mask[b:e,a:d,None]; o[b-y0:e-y0,a-x0:d-x0]=sub
        ys,xs=np.where(o[...,3]>60); bigs=[i for i in ids if i in big]
        info.append(dict(n=q+1,box=[int(xs.min()),int(ys.min()),int(xs.max()),int(ys.max())] if len(ys) else None,parts=len(bigs),edge=bool(len(ys) and (xs.min()<P*.15 or xs.max()>S-P*.15)))); fr.append(o)
    k=out/S; return [cv2.resize(f,None,fx=k,fy=k,interpolation=cv2.INTER_AREA) for f in fr],info,S
def un(f): al=np.clip(f[...,3:],0,255); return Image.fromarray(np.dstack([np.clip(np.where(al>0,f[...,:3]*255/np.maximum(al,1),0),0,255),al]).round().astype(np.uint8),'RGBA')
if __name__=='__main__':
    for p in sys.argv[1:]:
        F,I,S=frames(p); foot=[i['box'][3] for i in I]; hts=[i['box'][3]-i['box'][1] for i in I]
        print(os.path.basename(p),'cell',S,'| foot line spread',max(foot)-min(foot),'| heights',min(hts),max(hts),'| parts',[i['parts'] for i in I],'| edge',[i['n'] for i in I if i['edge']])
