import sheet as S,glob,shutil,numpy as np,cv2,json
from scipy import ndimage as ndi
R=S.R
B=dict(rhythm='4913ccec',pixel='6111cbf8',palette='c05cc1de',zen='a9c60295',echo='fbac3b4d',sage='63c11f3d',journey='83d20367',shelly='66ab87a1',otto='be4b8cb9',clementine='2367832e',inky='df918877',newton='129b38f0')
def desticker(im):
    # the white sticker rim becomes ground colour before cutting
    f=im.astype(np.float32); k,b,mode=S.key(f); bg=k>.5; d=ndi.distance_transform_edt(~bg); wh=(f.min(2)>150)&(f.max(2)-f.min(2)<70)&(d<16)
    soft=(d<16)&((f.min(2)>120)|(k>.12)); l,_=ndi.label(bg|wh|(soft&(d<4))); lab=np.bincount(l[bg]); lab[0]=0; big=l==lab.argmax()
    rim=big&~bg; rim=ndi.binary_dilation(rim,iterations=1)|rim; o=im.copy(); o[rim|bg]=b; return o
if __name__=='__main__':
    for id,b in B.items():
        f=glob.glob(f'/tmp/claude-tool-results/*/*{b}.jpg')[0]; shutil.copy(f,f'{R}/sheets/{id}.jpg'); src=f
        if id in('palette','otto'): src=f'/tmp/w2/{id}.png'; cv2.imwrite(src,desticker(cv2.imread(f)[:,:,::-1])[:,:,::-1])
        _,m=S.poses(id,src,9 if id=='journey' else 6); print(id,[(x['h'],x['w'],round(x['ax'])) for x in m])
    S.preview(list(B),'/tmp/w2/p12.jpg',s=.45)
