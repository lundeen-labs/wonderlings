"""repair.py: for steps that are too big to fill in on the computer. Builds a reference picture (each row: start pose, end pose) and the order for 5 painted steps in between, up to 5 gaps on one sheet.
repair.make(animal, gaps, name) with gaps=[(sheet, frame a, frame b)] (frames from 1)  -> /home/user/up/<name>.webp data, order text"""
import sys,os,io,base64; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from PIL import Image; from orders import COMMON; from animals import A
HD=os.path.dirname(HERE)
def cell(a,s,n):
    im=Image.open(f'{HD}/raw/{a}-{s}.webp').convert('RGBA'); c=im.width//5; n-=1; return im.crop((n%5*c,n//5*c,n%5*c+c,n//5*c+c)).resize((440,440),Image.LANCZOS)
def make(a,gaps):
    n=len(gaps); b=Image.new('RGBA',(880,440*n),'white')
    for r,(s,x,y) in enumerate(gaps): b.alpha_composite(cell(a,s,x),(0,440*r)); b.alpha_composite(cell(a,s,y),(440,440*r))
    f=io.BytesIO(); b.convert('RGB').save(f,'WEBP',quality=93); data='data:image/webp;base64,'+base64.b64encode(f.getvalue()).decode()
    rows='\n'.join(f'Row {r+1}: five drawings between the left pose and the right pose of row {r+1} of the attached picture, one sixth of the way, two sixths, three, four and five sixths. The first looks almost like the left pose, the last almost like the right pose.' for r in range(n))
    if n<5: rows+=f'\nRows {n+1} to 5: the resting pose of the character, five times each.'
    t=COMMON.format(look=A[a]['look'],stance=A[a]['stance'],frames='These are in-between drawings for hand-drawn animation. The attached picture has one pair of poses in each row: start on the left, end on the right. Every limb travels in a natural arc from its start to its end, passing through every height in between, and the body, face and tail change a little at a time. No limb is ever doubled or faded.\n'+rows).replace('The attached picture is the character:','The attached picture shows the character in pairs of poses:')
    return data,t
