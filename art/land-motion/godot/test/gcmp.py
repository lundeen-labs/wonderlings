import numpy as np
from PIL import Image
from scipy import ndimage as nd
for l in "reef desert wetlands jungle savanna polar orchard mountains sky space town grove canyon waterfall".split():
    o=[]
    for i,t in enumerate(('3.3','17.9')):
        a=np.asarray(Image.open(f'/home/user/gout/{l}_{t}.png').convert('RGB')).astype(float); b=np.asarray(Image.open(f'/home/user/pf/{l}/{i:04d}.jpg').convert('RGB')).astype(float)
        d=np.abs(a-b).mean(-1); s=nd.uniform_filter(d,9); y,x=np.unravel_index(s.argmax(),s.shape); o.append(f'{t}s mean {d.mean():.2f} p99.9 {np.percentile(d,99.9):.0f} worst {s.max():.0f} at ({x},{y})')
    print(l,a.shape[1::-1],' | '.join(o))
