import sys,base64,io,os
C='/mnt/project-files/animation-pilot/hd'
sys.path.insert(0,C+'/code'); os.chdir(C+'/code'); sys.dont_write_bytecode=True
import moves, numpy as np
from PIL import Image
from scipy import ndimage as N
def on(im,bg=(190,235,190)):
    b=Image.new('RGB',im.size,bg); b.paste(im,(0,0),im); return b
for a in sys.argv[1:]:
    im=Image.open(f'{C}/raw/{a}-rest.webp').convert('RGBA'); W,H=im.size; w=W/5;h=H/5
    al=np.array(im)[...,3]>40
    print('==',a,im.size)
    # blobs
    s=al[::2,::2]; L,n=N.label(s); ob=N.find_objects(L); sz=N.sum(s,L,range(1,n+1))
    main={}
    for i,(o,z) in enumerate(zip(ob,sz)):
        y0,y1,x0,x1=o[0].start*2,o[0].stop*2,o[1].start*2,o[1].stop*2
        cy,cx=[c*2 for c in N.center_of_mass(L==i+1)] if z>60 else (y0,x0)
        c=int(cy//h)*5+int(cx//w)+1
        if z>8000: main.setdefault(c,[]).append((x0-((c-1)%5)*w,y0-((c-1)//5)*h,x1-((c-1)%5)*w,y1-((c-1)//5)*h))
        elif z>60: print('  small blob cell',c,'px',int(z),'at',x0,y0,x1,y1)
        if (x0<=2 or y0<=2 or x1>=W-2 or y1>=H-2) and z>60: print('  TOUCHES SHEET EDGE cell',c)
    for c in range(1,26):
        m=main.get(c,[]); f=[tuple(int(v) for v in b) for b in m]
        fl=''
        if len(m)!=1: fl+=' COUNT%d'%len(m)
        for b in m:
            if b[0]<0 or b[1]<0 or b[2]>w or b[3]>h: fl+=' CROSS'
        if c in(5,6,7,8,9,10,11,12,13,14,25) and m and 1 in main:
            d=[int(p-q) for p,q in zip(m[0],main[1][0])]
            if max(map(abs,d))>14: fl+=' SHIFT%s'%d
        if fl: print('  cell',c,f,fl)
    d=moves.ref(a,800); r=Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).convert('RGBA')
    r.thumbnail((800,800)); cell=im.crop((0,0,int(w),int(h)))
    o=Image.new('RGB',(r.width+int(w)*2+20,820),(190,235,190)); o.paste(on(r),(0,0)); o.paste(on(cell),(r.width+10,0)); o.paste(on(im.crop((int(4*w),int(4*h),W,H))),(r.width+10+int(w),0)); o.save(f'/tmp/chk/{a}-ref.jpg')
    on(im).resize((2000,2000),Image.LANCZOS).save(f'/tmp/chk/{a}-sheet.jpg',quality=88)
