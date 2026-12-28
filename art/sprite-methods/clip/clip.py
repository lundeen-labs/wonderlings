# Puts today's sheets (left) beside the parts version (right) in one clip.
import json,math,subprocess,numpy as np
from PIL import Image,ImageDraw,ImageFont
S=json.load(open('clip/sheets.json'));pics={n:Image.open(f'page/{n}.webp').convert('RGBA') for n in S}
R=[np.memmap(f'clip/r{i}.raw',np.uint8,'r').reshape(-1,700,700,4) for i in range(4)]
F=lambda z:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',z)
T=[(2.6,1,'welcome','Wave'),(1.9,1,'tap','Tap him'),(1.5,1,'nod','Nod'),(3.6,1,None,'Follow a finger'),(6.4,.25,'tap','Tap him, four times slower')]
W,H=1280,720;bg=(201,236,217)
def cell(n,i):
    m=S[n];f=m['play'][min(i,len(m['play'])-1)];k,r=f%m['columns'],f//m['columns']
    c=Image.new('RGBA',(700,700));c.paste(pics[n].crop((k*m['w'],r*m['h'],(k+1)*m['w'],(r+1)*m['h'])),(int(300+m['x']),int(640+m['y'])));return c
base=Image.new('RGB',(W,H),bg);d=ImageDraw.Draw(base);d.line((640,96,640,H),fill=(47,22,6),width=3)
d.text((320,30),'Now: painted pictures',font=F(26),fill=(47,22,6),anchor='mm');d.text((960,30),'Test: 12 painted parts',font=F(26),fill=(47,22,6),anchor='mm')
p=subprocess.Popen('ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s 1280x720 -r 60 -i - -c:v libx264 -preset fast -crf 18 -pix_fmt yuv420p -movflags +faststart clip/beaker-two-ways.mp4'.split(),stdin=subprocess.PIPE)
g=0;br=0
for sec,sp,mv,lab in T:
    n=round(sec*60);im0=base.copy();ImageDraw.Draw(im0).text((640,72),lab,font=F(22),fill=(184,55,11),anchor='mm')
    for i in range(n):
        t=(i-12)/60*sp;br+=sp/60;dot=None
        if mv and t>=0 and t*30<len(S[mv]['play']): L=cell(mv,int(t*30))
        elif mv: L=cell('breathe',int(br*30)%len(S['breathe']['play']))
        else:
            a=i/n*math.pi*2;dot=(300+260*math.sin(a),330-190*math.sin(2*a));L=cell('look',round((max(-1,min(1,(dot[0]-300)/260))+1)/2*8))
        r=Image.fromarray(np.asarray(R[g%4][g//4]))
        f=im0.copy()
        for q,x in((L,20),(r,660)):
            q=q.resize((610,610),Image.BILINEAR);f.paste(q,(x,102),q)
            if dot:
                X,Y=x+dot[0]*610/700,102+dot[1]*610/700;ImageDraw.Draw(f).ellipse((X-13,Y-13,X+13,Y+13),fill=(184,55,11),outline='white',width=3)
        p.stdin.write(f.tobytes());g+=1
p.stdin.close();p.wait()
