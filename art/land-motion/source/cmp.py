import cv2,sys
import numpy as np
l,x,y,w,h=sys.argv[1],*map(int,sys.argv[2:6]);fr=sys.argv[6] if len(sys.argv)>6 else '0000'
import glob
m={'jungle':'jungle-landscape'}.get(l,l)
a=cv2.imread(f'/home/user/up/{m}.png');a=cv2.resize(a,(1664,928)) if a.shape[1]!=1664 else a
b=cv2.imread(f'f/{l}/{fr}.jpg');p=cv2.imread(f'out/{l}/plate.webp')
t=[i[y:y+h,x:x+w] for i in (a,p,b)]
s=min(3,640/w)
cv2.imwrite(f'/home/user/w/cmp_{l}.jpg',np.hstack([cv2.resize(i,None,fx=s,fy=s) for i in t]))
