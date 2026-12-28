"""inb.py: draws the pictures between two painted frames (RIFE v4, MIT licence, runs on the processor).
between(a,b,[t...]) : a, b premultiplied RGBA float 0-255, same size -> list of frames. The motion is worked out on the colours, then the real colours AND the transparency are moved with it."""
import sys,os,torch,numpy as np
sys.path.insert(0,'/home/user/inb' if os.path.isdir('/home/user/inb/rife') else '/mnt/project-files/animation-pilot/hd/tool')
from rife.IFNet_HDv3 import IFNet
torch.set_grad_enabled(False); _d=torch.device('cpu'); _n=None
def net():
    global _n
    if _n is None:
        import rife; p=os.path.join(os.path.dirname(rife.__file__),'flownet.pkl'); s=torch.load(p,map_location='cpu',weights_only=True)
        _n=IFNet(_d); _n.load_state_dict({k.replace('module.',''):v for k,v in s.items()},strict=False); _n.eval()
    return _n
def T(f,bg=(150,190,150)):
    c=f[...,:3]+np.array(bg,np.float32)*(1-f[...,3:]/255); x=np.dstack([c,f]).astype(np.float32)/255; h,w=x.shape[:2]; H,W=(h+63)//64*64,(w+63)//64*64
    x=np.pad(x,((0,H-h),(0,W-w),(0,0))); return torch.from_numpy(x.transpose(2,0,1))[None].contiguous(),h,w
def between(a,b,ts,scale=1.0,ens=True):
    A,h,w=T(a); B,_,_=T(b); o=[]
    for t in ts:
        r=net()(torch.cat((A,B),1),float(t),[8/scale,4/scale,2/scale,1/scale],ensemble=ens)[2][3]
        o.append((r[0,3:7,:h,:w].numpy().transpose(1,2,0)*255).clip(0,255))
    return o
