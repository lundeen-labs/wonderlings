import sys; sys.path.insert(0,'/tmp/w/src')
from cut import *
W='/tmp/w/'
tiles=[]
for p in ['neutral','wide','thump','up','look','thumb','happy']:
    a=cutout(W+f'atlas/{p}.png',seeds=[(292,505)]); save(W+f'cut/atlas_{p}.png',a); tiles.append(cv2.resize(over((40,140,150),a),(400,400)))
for p in ['neutral','hands','lup','rup']:
    a=cutout(W+f'beaker/{p}.png',seeds=[]); save(W+f'cut/beaker_{p}.png',a); tiles.append(cv2.resize(over((40,140,150),a),(400,400)))
tiles.append(np.zeros((400,400,3),np.uint8))
g=np.vstack([np.hstack(tiles[i:i+4]) for i in range(0,12,4)])
cv2.imwrite(W+'chk1.png',g[:,:,::-1])
t=[]
for p,s in [('base',[(715,700)]),('blink',[]),('look',[]),('notail',[(830,650)]),('paw',[(725,700)]),('wrap_rej',[(722,690),(598,606)])]:
    a=cutout(W+f'luna/{p}.jpg',seeds=s,thr=240); save(W+f'cut/luna_{p}.png',a); t.append(cv2.resize(over((200,90,60),a),(500,500)))
cv2.imwrite(W+'chk2.png',np.vstack([np.hstack(t[:3]),np.hstack(t[3:])])[:,:,::-1])
