from common import *
s=Land('canyon','x')
G=[(1052.5,286,42,52.5),(1106,331,21.5,27),(1104,466,40,43),(1139.5,500,35.5,48),(1056.5,534,48.5,60),(1050,589,39,43.5),(1123.5,582,29.5,35.5),(643,476,28,31)]
m=ell(*[(x+5,y,a+9,b+4) for x,y,a,b in G]); b=s.base.copy()
import time; t=time.time(); s.patch(m,2); print(time.time()-t); l=s.base; s.base=b.copy(); s.patch(m,2,mode='shift'); print(time.time()-t)
Image.fromarray(u8(np.hstack([l[200:660,580:1240],s.base[200:660,580:1240]]))).save('/home/user/w/ft.jpg')
