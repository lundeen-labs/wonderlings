"""zoom.py <animal> <movement> x0 y0 x1 y1 [first last] [tile]: one part of every picture, large, to check hands -> /tmp/zoom.jpg   (x0..y1 as shares of the picture, 0 to 1)"""
import sys,json
from PIL import Image,ImageDraw
a,m=sys.argv[1:3]; X=list(map(float,sys.argv[3:7])); D='/mnt/project-files/animation-pilot/hd/moves/'+a+'/'; j=json.load(open(D+a+'.json'))['moves'][m]; f0,f1=(int(sys.argv[7]),int(sys.argv[8])) if len(sys.argv)>8 else (1,j['count']); t=int(sys.argv[9]) if len(sys.argv)>9 else 230
i=Image.open(D+j['sheet']).convert('RGBA'); w,h=j['w'],j['h']; b=[int(X[0]*w),int(X[1]*h),int(X[2]*w),int(X[3]*h)]; th=int(t*(b[3]-b[1])/(b[2]-b[0])); c=1840//t; n=f1-f0+1; o=Image.new('RGB',(c*t,-(-n//c)*th),(196,222,240)); d=ImageDraw.Draw(o)
for q in range(n):
    k=q+f0-1; x,y=k%j['columns']*w,k//j['columns']*h; g=i.crop((x+b[0],y+b[1],x+b[2],y+b[3])).resize((t,th),Image.LANCZOS); o.paste(g,(q%c*t,q//c*th),g); d.text((q%c*t+3,q//c*th+2),str(k+1),fill='black')
o.save('/tmp/zoom.jpg',quality=90); print(o.size,w,h)
