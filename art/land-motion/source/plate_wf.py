import glob; from PIL import Image; import numpy as np
fs=['s1hqzq','wi5ud6','758n0q','vj9o9a','elabq4','ii5npu']; R=[(294,118,624,392),(619,118,949,392),(944,118,1274,392),(294,392,624,666),(619,392,949,666),(944,392,1274,666)]
k=2.45; C=Image.new('RGB',(int(980*k),int(548*k)))
for f,(a,b,c,d) in zip(fs,R):
    im=Image.open(glob.glob(f'/tmp/claude-tool-results/*/*{f}*.png')[0]).convert('RGB').resize((round((c-a)*k),round((d-b)*k)),Image.LANCZOS)
    e=3; im=im.crop((e,e,im.width-e,im.height-e)); C.paste(im,(round((a-294)*k)+e,round((b-118)*k)+e))
C.save('wf_plate_raw.png'); a=np.asarray(C).astype(int)
print(C.size,[ (a[y,1200]).tolist() for y in range(0,12)],[(a[600,x]).tolist() for x in range(0,10)],[(a[600,-x]).tolist() for x in range(1,10)],[(a[-y,1200]).tolist() for y in range(1,10)])
