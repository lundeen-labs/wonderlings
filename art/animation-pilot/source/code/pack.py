import numpy as np,cv2,json,os,sys,shutil
from PIL import Image
O='/mnt/project-files/animation-pilot'; 
info={'atlas':('Chest thump',),'beaker':('Banana juggle',),'luna':('Snowball roll and tail catch',)}
n=sys.argv[1]; a=np.load(f'/tmp/w/{n}.npy'); N,h,w=a.shape[:3]
os.makedirs(f'{O}/{n}',exist_ok=True); os.makedirs('/tmp/w/page/img',exist_ok=True)
def rs(f,s):
    f=f.astype(np.float32); al=f[...,3:]/255; p=np.dstack([f[...,:3]*al,f[...,3]]); p=cv2.resize(p,None,fx=s,fy=s,interpolation=cv2.INTER_AREA); al=p[...,3:]/255
    return np.dstack([np.where(al>1e-3,p[...,:3]/np.maximum(al,1e-3),0),p[...,3]]).clip(0,255).astype(np.uint8)
def webp(fr,fps,path,q):
    im=[Image.fromarray(f,'RGBA') for f in fr]; im[0].save(path,save_all=True,append_images=im[1:],duration=[round(1000*(i+1)/fps)-round(1000*i/fps) for i in range(len(im))],loop=0,quality=q,alpha_quality=90,method=4); return os.path.getsize(path)
s1=.8; big=[rs(f,s1) for f in a]
r={'page_webp':webp(big,24,f'/tmp/w/page/img/{n}.webp',76)}
shutil.copy(f'/tmp/w/page/img/{n}.webp',f'{O}/{n}/{n}-loop-24fps.webp')
Image.fromarray(big[0],'RGBA').save(f'/tmp/w/page/img/{n}-still.webp',quality=85)
# engine sheet: every 2nd frame, 12 fps
s2=320/h; sm=[rs(f,s2) for f in a[::2]]; fh,fw=sm[0].shape[:2]; cols=8; rows=-(-len(sm)//cols); S=np.zeros((rows*fh,cols*fw,4),np.uint8)
for i,f in enumerate(sm): y,x=divmod(i,cols); S[y*fh:(y+1)*fh,x*fw:(x+1)*fw]=f
Image.fromarray(S,'RGBA').save(f'{O}/{n}/{n}-sheet-12fps.png',optimize=True); Image.fromarray(S,'RGBA').save(f'{O}/{n}/{n}-sheet-12fps.webp',quality=82,method=4)
json.dump({'animal':n,'action':info[n][0],'frame_width':fw,'frame_height':fh,'columns':cols,'rows':rows,'frames':len(sm),'fps':12,'loop':True,'godot':{'hframes':cols,'vframes':rows}},open(f'{O}/{n}/{n}-sheet-12fps.json','w'),indent=1)
r.update(sheet=(cols*fw,rows*fh),png=os.path.getsize(f'{O}/{n}/{n}-sheet-12fps.png'),webp=os.path.getsize(f'{O}/{n}/{n}-sheet-12fps.webp'),frames=N,sec=N/24); print(n,r)
