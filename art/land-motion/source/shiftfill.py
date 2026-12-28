import cv2,sys,numpy as np
d=np.load(sys.argv[1]); im=d['im']; hole=d['hole']; bad=d['bad']
lab=cv2.cvtColor(im,cv2.COLOR_RGB2LAB); m=np.where(hole>0,0,255).astype(np.uint8)
out=np.zeros_like(lab); cv2.setRNGSeed(1); cv2.xphoto.inpaint(lab,m,out,cv2.xphoto.INPAINT_SHIFTMAP); np.save(sys.argv[2],cv2.cvtColor(out,cv2.COLOR_LAB2RGB))
