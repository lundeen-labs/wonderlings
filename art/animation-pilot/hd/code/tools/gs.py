"""gs.py out.jpg animal:move:k ... : single pictures side by side, 300 px, with their names"""
import json,sys
from PIL import Image,ImageDraw
X=sys.argv[2:]; n=6; W=325; o=Image.new('RGB',(W*n,(len(X)+n-1)//n*W),(190,235,190)); D=ImageDraw.Draw(o)
for i,x in enumerate(X):
    a,m,k=x.split(':'); k=int(k)-1; d=f'/mnt/project-files/animation-pilot/hd/moves/{a}/'; j=json.load(open(d+a+'.json'))['moves'][m]; s=Image.open(d+j['sheet']); c=j['columns']
    f=s.crop((k%c*j['w'],k//c*j['h'],k%c*j['w']+j['w'],k//c*j['h']+j['h'])); f.thumbnail((W-6,W-20)); p=(i%n*W,i//n*W+16); o.paste(f,p,f); D.text((p[0]+3,p[1]-14),x,fill=(160,0,0))
o.save(sys.argv[1],quality=90)
