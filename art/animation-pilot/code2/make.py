import sys,importlib,multiprocessing as mp,time
from eng import *
from PIL import Image
def bbox(fr):
    m=np.max([f[...,3] for f in fr],0)>.02; ys,xs=np.where(m); return max(xs.min()-4,0),max(ys.min()-4,0),min(xs.max()+5,m.shape[1]),min(ys.max()+5,m.shape[0])
def one(a):
    cl,full=a; t=time.time(); O=f'{R}/{cl.id}'; os.makedirs(O,exist_ok=True); k=f'{cl.id}-{cl.name}'
    if not full:
        n=16; fr=[cl.frame(i*cl.T/n) for i in range(n)]
    else: fr=cl.render()
    if not full:
        s=.42; T=[]
        for i,f in enumerate(fr):
            g=cv2.resize(f,None,fx=s,fy=s,interpolation=cv2.INTER_AREA); g=(g[...,:3]*255+np.array([190,215,232])*(1-g[...,3:])).clip(0,255).astype(np.uint8).copy(); cv2.putText(g,f'{k} {i*cl.T/n:.1f}',(3,11),0,.36,(0,0,0),1); g[-1]=120; g[:,-1]=120; T.append(g[:,:,::-1])
        cv2.imwrite(f'/tmp/w2/out/{k}.jpg',np.vstack([np.hstack(T[:8]),np.hstack(T[8:])])); return k,round(time.time()-t,1)
    x0,y0,x1,y1=bbox(fr); im=[to8(f[y0:y1,x0:x1]) for f in fr]; pi=[Image.fromarray(f,'RGBA') for f in im]
    dur=[round(1000*(i+1)/FPS)-round(1000*i/FPS) for i in range(len(im))]
    pi[0].save(f'{O}/{k}-loop-24fps.webp',save_all=True,append_images=pi[1:],duration=dur,loop=0,quality=74,alpha_quality=85,method=3); pi[0].save(f'{O}/{k}-still.webp',quality=82)
    # smaller copy for the page
    PG='/mnt/project-files/animation-pilot/page2/m'; os.makedirs(PG,exist_ok=True); z=min(1,250/(y1-y0),420/(x1-x0)); sm=[Image.fromarray(to8(cv2.resize(f[y0:y1,x0:x1],None,fx=z,fy=z,interpolation=cv2.INTER_AREA)),'RGBA') for f in fr]
    sm[0].save(f'{PG}/{k}.webp',save_all=True,append_images=sm[1:],duration=dur,loop=0,quality=58,alpha_quality=60,method=4); sm[len(sm)//2 if cl.name=='signature' else 0].save(f'{PG}/{k}-still.webp',quality=75)
    json.dump([sm[0].width,sm[0].height,round(cl.N/FPS,1)],open(f'{PG}/{k}.json','w'))
    # 12 fps sheet, 264 px tall like the game's own sprites
    z=min(1,300/(y1-y0)); sm_=[to8(cv2.resize(f[y0:y1,x0:x1],None,fx=z,fy=z,interpolation=cv2.INTER_AREA)) for f in fr[::2]]; h,w=sm_[0].shape[:2]; cols=max(1,min(10,4000//w)); rows=-(-len(sm_)//cols); S=np.zeros((rows*h,cols*w,4),np.uint8)
    for i,f in enumerate(sm_): r,c=divmod(i,cols); S[r*h:(r+1)*h,c*w:(c+1)*w]=f
    Image.fromarray(S,'RGBA').save(f'{O}/{k}-sheet-12fps.webp',quality=80,method=3)
    json.dump({'animal':cl.id,'clip':cl.name,'seconds':round(cl.N/FPS,2),'frame_width':w,'frame_height':h,'columns':cols,'rows':rows,'frames':len(sm_),'fps':12,'loop':True,'feet':[round((cl.W/2-x0)*z),round((cl.H-cl.g-y0)*z)],'godot':{'hframes':cols,'vframes':rows}},open(f'{O}/{k}-sheet-12fps.json','w'),indent=1)
    seam=float(np.abs(fr[0]-fr[-1]).mean()*255); typ=float(np.mean([np.abs(a-b).mean() for a,b in zip(fr,fr[1:])])*255); mx=float(np.max([np.abs(a-b).mean() for a,b in zip(fr,fr[1:])])*255)
    return k,cl.N,round(seam,2),round(typ,2),round(mx,2),os.path.getsize(f'{O}/{k}-loop-24fps.webp')//1024,round(time.time()-t,1)
if __name__=='__main__':
    full='full' in sys.argv; mods=[a for a in sys.argv[1:] if not a.startswith('-') and a!='full' and ':' not in a]; only=[a[1:] for a in sys.argv if a.startswith(':')]
    C=[]; 
    for m in mods: C+=importlib.import_module(m).clips()
    if only: C=[c for c in C if c.id in only]
    with mp.Pool(4) as p:
        for r in p.imap(one,[(c,full) for c in C]): print(*r,flush=True)
