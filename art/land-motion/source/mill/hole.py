from base import *
from PIL import ImageDraw
P=painting('town').astype(np.uint8)
# sail outlines in map px, traced on the painting (z=1.875 view, origin 640,30)
Z=lambda pts:[(640+x/1.875,30+y/1.875) for x,y in pts]
UL=Z([(62,118),(75,112),(130,46),(346,284),(322,322),(384,384),(345,420),(290,352),(66,130)])
UR=Z([(610,58),(694,150),(470,388),(428,346),(380,412),(345,378),(606,62)])
LL=Z([(258,426),(302,466),(345,415),(376,444),(132,724),(62,650)])
LR=Z([(385,398),(436,452),(450,460),(690,692),(616,764),(388,518),(424,466),(368,424)])
def mask(g=0):
    im=Image.new('L',(1664*4,928*4)); d=ImageDraw.Draw(im)
    for p in (UL,UR,LL,LR): d.polygon([(x*4,y*4) for x,y in p],fill=255)
    cx,cy=640+357/1.875,30+402/1.875; r=17
    d.ellipse([(cx-r)*4,(cy-r)*4,(cx+r)*4,(cy+r)*4],fill=255)
    a=np.asarray(im.resize((1664,928),1))>40
    return nd.binary_dilation(a,iterations=g) if g else a
if __name__=='__main__':
    q=P.copy(); q[mask(1)]=(255,0,255); Image.fromarray(q).crop((660,40,1020,440)).resize((1440,1600),3).save('x.png')
