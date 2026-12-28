"""look.py <animal> <movement> [scale]: every picture of a movement on a blue ground, numbered, to check by eye -> /tmp/look-<animal>-<movement>.jpg"""
import sys,json
from PIL import Image,ImageDraw
a,m=sys.argv[1:3]; k=float(sys.argv[3]) if len(sys.argv)>3 else .62; HD='/mnt/project-files/animation-pilot/hd/moves/'+a
J=json.load(open(f'{HD}/{a}.json'))['moves'].get(m) if not m.startswith('test_') else dict(sheet=m+'.webp',columns=int(sys.argv[4]),w=int(sys.argv[5]),h=int(sys.argv[6]),count=int(sys.argv[7]))
i=Image.open(f"{HD}/{J['sheet']}").convert('RGBA'); w,h=int(J['w']*k),int(J['h']*k); c=max(1,1900//w); n=J['count']; o=Image.new('RGB',(c*w,-(-n//c)*h),(196,222,240)); d=ImageDraw.Draw(o)
for q in range(n):
    f=i.crop((q%J['columns']*J['w'],q//J['columns']*J['h'],q%J['columns']*J['w']+J['w'],q//J['columns']*J['h']+J['h'])).resize((w,h),Image.LANCZOS); o.paste(f,(q%c*w,q//c*h),f); d.text((q%c*w+3,q//c*h+2),str(q+1),fill='black')
p=f"/tmp/look-{a}-{m.replace(':','_').replace('.','_')}.jpg"; o.save(p,quality=88); print(p,o.size)
