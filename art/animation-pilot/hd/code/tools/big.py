"""big.py out.jpg animal move k k k ... : those pictures large, numbers from 1"""
import json,sys
from PIL import Image
o,a,m,*ks=sys.argv[1:]; d=f'/mnt/project-files/animation-pilot/hd/moves/{a}/'; j=json.load(open(d+a+'.json'))['moves'][m]; s=Image.open(d+j['sheet']); c=j['columns']; W,H=j['w']*2//3,j['h']*2//3
r=Image.new('RGB',(W*len(ks),H),(190,235,190))
for i,k in enumerate(ks): k=int(k)-1; f=s.crop((k%c*j['w'],k//c*j['h'],k%c*j['w']+j['w'],k//c*j['h']+j['h'])).resize((W,H)); r.paste(f,(i*W,0),f)
r.save(o)
