import numpy as np,sys
from PIL import Image
a=np.fromfile(sys.argv[1],np.uint8).reshape(-1,700,700,4);n=len(a);c=int(sys.argv[3]);z=int(sys.argv[4]);r=-(-n//c)
S=Image.new('RGB',(c*z,r*z),(200,225,210))
for k in range(n):
    f=a[k].astype(float);S.paste(Image.fromarray((f[...,:3]+np.array([200,225,210])*(1-f[...,3:]/255)).clip(0,255).astype(np.uint8)).resize((z,z),3),((k%c)*z,(k//c)*z))
S.save(sys.argv[2])
