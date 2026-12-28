import sys; sys.path.insert(0,'/tmp/w/src')
from cut import *
import glob
p=glob.glob('/tmp/claude-tool-results/*/*3f9536f6.jpg')[0]
a=cutout(p,thr=243)
l,n=ndi.label(ndi.binary_dilation(a[...,3]>30,iterations=3)); names={}
for i,s in enumerate(ndi.find_objects(l)):
    y,x=s; 
    if (y.stop-y.start)*(x.stop-x.start)<5000: continue
    cx,cy=(x.start+x.stop)/2,(y.start+y.stop)/2
    nm=[['bamboo','banana','basket'],['snowball','bank','leaf']][int(cy>424)][min(int(cx//421),2)]
    b=a[s].copy(); b[l[s]!=i+1]=0; save(f'/tmp/w/cut/p_{nm}.png',b); print(nm,b.shape)
