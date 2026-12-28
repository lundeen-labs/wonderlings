"""make.py <animal> ... : turns the painted 4096 sheets in raw/ into game files.
game/<id>/<sheet>.webp  5 x 5 frames of 512 px, feet on one line, true transparency
game/<id>/<id>.json     every animation: sheet, frames, seconds, loop
play/<id>/<sheet>.webp  the same at 400 px for the page;  check/<id>-<sheet>.jpg to look at"""
import os,sys,json,cv2,numpy as np
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from hd import frames,un
HD=os.path.dirname(HERE); SHEETS=['rest','touch','teach','show','cheer','idle','sig','acts']; S=512; FOOT=.90
def seq(a,b,s): return [[i,s] for i in range(a,b+1)]
M='mouth_'
ANIMS={ # name: (sheet, [[frame, seconds]...], loop)
 'breathe':('rest',[[1,.5],[2,.35],[3,.6],[4,.35]],1),'blink':('rest',[[6,.06],[5,.10],[6,.06]],0),
 'look_left':('rest',[[7,.8]],0),'look_right':('rest',[[8,.8]],0),'look_up':('rest',[[9,.8]],0),'look_down':('rest',[[10,.8]],0),
 M+'closed':('rest',[[11,.1]],0),M+'s':('rest',[[12,.1]],0),M+'e':('rest',[[13,.1]],0),M+'ah':('rest',[[14,.1]],0),M+'er':('rest',[[15,.1]],0),M+'oo':('rest',[[16,.1]],0),
 'talk':('rest',[[11,.1],[14,.1],[12,.09],[13,.11],[11,.08],[15,.1],[14,.12],[12,.1]],1),
 'call_child':('rest',[[17,.3],[18,.16],[19,.16],[18,.16],[19,.16],[20,.7]],0),'habit':('rest',[[21,.6],[22,.18],[23,.3],[24,.8],[25,.4]],0),
 'tap':('touch',[[2,.28],[3,.3],[4,.5],[5,.4]],0),
 'watch_low_left':('touch',[[6,.3]],0),'watch_high_left':('touch',[[7,.3]],0),'watch_up':('touch',[[8,.3]],0),'watch_high_right':('touch',[[9,.3]],0),'watch_low_right':('touch',[[10,.3]],0),
 'follow_right':('touch',[[6,.22],[7,.2],[8,.2],[9,.2],[10,.35]],0),'follow_left':('touch',[[10,.22],[9,.2],[8,.2],[7,.2],[6,.35]],0),
 'nod':('touch',[[11,.15],[12,.18],[13,.28],[14,.25],[15,.6]],0),'try_again':('touch',[[16,.4],[17,.6],[18,.35],[19,.6],[20,.6]],0),'tickle':('touch',[[21,.25],[22,.2],[23,.22],[24,.22],[23,.2],[24,.22],[25,.5]],0),
 'point_left':('teach',[[1,.9]],0),'point_up_left':('teach',[[2,.9]],0),'point_up':('teach',[[3,.9]],0),'point_up_right':('teach',[[4,.9]],0),'point_right':('teach',[[5,.9]],0),
 'hint':('teach',[[6,.5],[7,.7],[8,.6],[9,.8],[10,.5]],0),'your_turn':('teach',[[11,.25],[12,.4],[13,.25],[14,.8],[15,.6]],0),'wait':('teach',[[16,1.2],[17,1.2],[18,1.0],[19,1.1],[20,.6]],1),
 'notebook':('teach',[[21,.35],[22,.4],[23,.4],[24,.4],[23,.4],[24,.5],[25,1.2]],0),
 'welcome':('show',[[1,.35],[2,.3],[3,.2],[4,.2],[3,.2],[4,.2],[5,.8]],0),'show_how':('show',[[6,.5],[7,.3],[8,.4],[9,.45],[10,.7]],0),
 'slow_breath':('show',[[11,.6],[12,.8],[13,1.2],[14,1.0],[15,.8],[16,.8],[17,1.3],[18,1.1],[19,.9],[20,1.0]],0),'you_can_do_it':('show',[[21,.3],[22,.4],[23,.25],[24,.5],[25,.8]],0),
 'clap':('cheer',[[1,.25],[2,.12],[3,.16],[4,.12],[5,.16],[4,.12],[3,.16],[4,.3]],0),'jump':('cheer',[[6,.18],[7,.1],[8,.3],[9,.12],[10,.35]],0),
 'dance':('cheer',[[11,.22],[12,.16],[13,.22],[14,.2],[11,.22],[12,.16],[13,.22],[14,.2],[15,.3],[16,.14],[17,.14],[18,.14],[19,.25],[20,.8]],0),'proud':('cheer',[[21,.45],[22,.45],[23,.5],[24,.6],[25,1.0]],0),
 'idle':('idle',[[1,.4]]+seq(2,24,.17)+[[25,.5]],1),'signature':('sig',[[1,.3]]+seq(2,24,.15)+[[25,.5]],0)}
ACTIDS=None
def acts(a):
    global ACTIDS
    if ACTIDS is None:
        ACTIDS={}
        for r in json.load(open('/mnt/project-files/k5-plan/land-grade-map.json')): ACTIDS.setdefault(r['teacher'],[]).append(r['id'])
    ids=ACTIDS[a]; n=len(ids); d=[10,10] if n==2 else [7,7,6] if n==3 else [5]*n if n in(4,5) else [4]*6; o={}; k=1
    for i,m in zip(ids,d): o['act:'+i]=('acts',[[k,.3]]+seq(k+1,k+m-2,.28 if m<8 else .24)+[[k+m-1,.5]],0); k+=m
    if n<5: o['high_five']=('acts',[[21,.3],[22,.25],[23,.35],[24,.6],[25,.4]],0)
    return o
def shift(f,dx,dy): return cv2.warpAffine(f,np.float32([[1,0,dx],[0,1,dy]]),(f.shape[1],f.shape[0]),flags=cv2.INTER_LINEAR)
def foot(f): r=np.where((f[...,3]>90).sum(1)>f.shape[1]*.02)[0]; return int(r.max())
def lower(f,F): return (f[...,3]*(np.arange(f.shape[0])[:,None]>F*.62)).astype(np.float32)
def reg(b,f,F):
    """small shift that lays the lower body of f on the lower body of b"""
    g=lambda x:cv2.GaussianBlur((x[...,:3].mean(2)*.5+x[...,3]*.5)*(np.arange(x.shape[0])[:,None]>F*.62),(0,0),2).astype(np.float32)
    (dx,dy),r=cv2.phaseCorrelate(g(f),g(b),cv2.createHanningWindow((b.shape[1],b.shape[0]),cv2.CV_32F)); return (dx,dy) if abs(dx)<14 and abs(dy)<14 else (0,0)
def still(F,idx,base=0):
    """rows where only the eyes or the mouth change: keep the body of one frame, take only the changed face from the others"""
    b=F[base]; ft=foot(b); G={i:shift(F[i],*reg(b,F[i],ft)) for i in idx}
    d=[cv2.GaussianBlur(np.abs(G[i][...,:3]-b[...,:3]).max(2),(0,0),2.2) for i in idx]; m=(np.max(d,0)>26).astype(np.uint8)
    m[int(ft*.80):]=0                                                    # never the body
    m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); k,lab,st,ce=cv2.connectedComponentsWithStats(cv2.dilate(m,np.ones((9,9),np.uint8)))
    keep=np.zeros_like(m); inner=cv2.erode((b[...,3]>200).astype(np.uint8),np.ones((13,13),np.uint8))
    for i in range(1,k):
        q=lab==i
        if st[i,4]>250 and (q&(inner>0)).sum()>.8*q.sum(): keep[q]=1   # inside the head, not along its edge
    w=cv2.GaussianBlur(cv2.dilate(keep,np.ones((11,11),np.uint8)).astype(np.float32),(0,0),4)[...,None]
    for i in idx: F[i]=G[i]*w+b*(1-w)
    return float(keep.mean())
def build(a):
    out={}; rep=[]; O=f'{HD}/game/{a}'; P=f'{HD}/play/{a}'; [os.makedirs(x,exist_ok=True) for x in (O,P,HD+'/check')]
    have=[s for s in SHEETS if os.path.exists(f'{HD}/raw/{a}-{s}.webp')]
    for s in have:
        F,I,C=frames(f'{HD}/raw/{a}-{s}.webp',out=768); ft=[foot(f) for f in F]
        air={'cheer':[6,7,8]}.get(s,[])                                   # frames that really leave the ground
        for r in range(5):
            row=[r*5+j for j in range(5)]; g=np.median([ft[i] for i in row if i not in air]); 
            for i in row: F[i]=shift(F[i],0,round(768*FOOT)-g-(ft[i]-g if (i not in air and abs(ft[i]-g)<12) else 0))
        if s=='rest': e=still(F,[4,5,6,7,8,9]); m=still(F,[10,11,12,13,14]); rep.append(f'eyes {e:.3f} mouth {m:.3f}')
        if s=='touch': pass
        edge=[i+1 for i,f in enumerate(F) if max(f[:3,:,3].max(),f[-3:,:,3].max(),f[:,:3,3].max(),f[:,-3:,3].max())>40]
        for size,d,q in ((S,O,92),(400,P,86)):
            at=Image.new('RGBA',(size*5,size*5))
            for i,f in enumerate(F): at.paste(un(cv2.resize(f,(size,size),interpolation=cv2.INTER_AREA)),(i%5*size,i//5*size))
            at.save(f'{d}/{s}.webp',quality=q,alpha_quality=100,method=5)
            if size==400: c=Image.new('RGB',at.size,(196,222,240)); c.paste(at,(0,0),at); c.resize((1400,1400),Image.LANCZOS).save(f'{HD}/check/{a}-{s}.jpg',quality=88)
        rep.append(f"{s}: floor spread {max(ft)-min(ft)}, touches edge {edge or 'none'}, empty {[i['n'] for i in I if not i['box']] or 'none'}, loose parts {[(i['n'],i['parts']) for i in I if i['parts']>1] or 'none'}")
    an={k:dict(sheet=v[0],frames=[x[0]-1 for x in v[1]],secs=[x[1] for x in v[1]],loop=bool(v[2])) for k,v in {**ANIMS,**acts(a)}.items() if v[0] in have}
    json.dump(dict(id=a,cell=S,columns=5,foot_y=FOOT,sheets={s:s+'.webp' for s in have},anims=an),open(f'{O}/{a}.json','w'),indent=0); json.dump(dict(id=a,cell=400,columns=5,foot_y=FOOT,sheets={s:s+'.webp' for s in have},anims=an),open(f'{P}/{a}.json','w'))
    print(a,len(have),'sheets',len(an),'animations'); [print('  ',r) for r in rep]
if __name__=='__main__': [build(a) for a in sys.argv[1:]]
