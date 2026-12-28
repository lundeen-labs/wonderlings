"""stitch.py <id> <activity>: joins the two newest half-sheet captures (top, bottom) into raw/<id>-<activity>.png"""
import sys,glob,os,shutil
from PIL import Image
c=[f for f in sorted(glob.glob('/tmp/claude-tool-results/*/*claude-in-chrome*.png'),key=os.path.getmtime)]
c=[f for f in c if Image.open(f).size==(1568,784)][-2:]
a,b=[Image.open(f).convert('RGB') for f in sorted(c,key=lambda f:os.path.basename(f).split('-blob-')[1].split('-')[0])]
o=Image.new('RGB',(1568,1568)); o.paste(a,(0,0)); o.paste(b,(0,784))
p=f'/mnt/project-files/animation-pilot/nb/raw/{sys.argv[1]}-{sys.argv[2]}.png'; o.save(p); print(p)
