"""sm.py out.jpg animal:movement ... : every picture, small, one block after another, for looking"""
import json,sys
from PIL import Image,ImageDraw
W,H=130,146; rows=[]
def has(x):
    a,m=x.split(':',1)
    try: return m in json.load(open(f'/mnt/project-files/animation-pilot/hd/moves/{a}/{a}.json'))['moves']
    except OSError: return False
for x in [y for y in sys.argv[2:] if has(y) or print('not built',y)]:
    a,m=x.split(':',1); d=f'/mnt/project-files/animation-pilot/hd/moves/{a}/'; j=json.load(open(d+a+'.json'))['moves'][m]; s=Image.open(d+j['sheet']).convert('RGBA'); n=j['count']; c=j['columns']
    o=Image.new('RGB',(15*W,-(-n//15)*H),(190,235,190))
    for k in range(n):
        f=s.crop((k%c*j['w'],k//c*j['h'],k%c*j['w']+j['w'],k//c*j['h']+j['h'])); f.thumbnail((W,H)); o.paste(f,(k%15*W,k//15*H),f); ImageDraw.Draw(o).text((k%15*W+2,k//15*H),str(k+1),fill=(0,0,0))
    ImageDraw.Draw(o).text((30,2),x,fill=(200,0,0)); rows.append(o)
t=Image.new('RGB',(15*W,sum(r.height+6 for r in rows))); y=0
for r in rows: t.paste(r,(0,y)); y+=r.height+6
t.save(sys.argv[1],quality=88)
