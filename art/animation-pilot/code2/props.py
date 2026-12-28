import sys,glob,shutil,os
from sheet import *
def run(name,blob,names,cols,n):
    f=glob.glob(f'/tmp/claude-tool-results/*/*{blob}.jpg')[0]; shutil.copy(f,f'{R}/sheets/props-{name}.jpg'); im=cv2.imread(f)[:,:,::-1]; o=cut(im); ps=parts(o,n,cols); os.makedirs(f'{R}/cut/props',exist_ok=True)
    for nm,(p,_,_) in zip(names,ps):
        ys,xs=np.where(p[...,3]>60); p=p[max(ys.min()-2,0):ys.max()+1,max(xs.min()-2,0):xs.max()+3]; save(f'{R}/cut/props/{nm}.png',p); print(nm,p.shape[1],p.shape[0],end='; ')
    print()
if __name__=='__main__': names=sys.argv[4].split(','); run(sys.argv[1],sys.argv[2],names,int(sys.argv[3]),len(names))
