import cv2,numpy as np
W='/tmp/w/cut/'
def g(p):
    a=cv2.imread(W+p+'.png',-1).astype(np.float32); al=a[...,3:]/255; return (a[...,:3]*al+255*(1-al)).astype(np.uint8)
def reg(ref,img,box,pad=26):
    x0,y0,x1,y1=box; T=ref[y0:y1,x0:x1]; S=img[y0-pad:y1+pad,x0-pad:x1+pad]
    r=cv2.matchTemplate(S,T,cv2.TM_CCOEFF_NORMED); _,m,_,l=cv2.minMaxLoc(r); return l[0]-pad,l[1]-pad,round(m,3)
n=g('atlas_neutral')
for p in ['wide','thump','up','look','thumb','happy']:
    i=g('atlas_'+p); print(p,'hair',reg(n,i,(200,40,380,140)),'nose/cheek',reg(n,i,(250,205,340,250)),'feet',reg(n,i,(180,510,400,560)),'belly',reg(n,i,(240,400,350,470)))
n=g('beaker_neutral')
for p in ['hands','lup','rup']:
    i=g('beaker_'+p); print(p,'gog',reg(n,i,(190,55,400,165),30),'nose',reg(n,i,(270,235,320,265),30),'feet',reg(n,i,(205,480,375,520),30),'tail',reg(n,i,(420,320,490,400),30))
