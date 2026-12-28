import numpy as np, json, os, sys
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd
R='/home/user/wonderlings/'; W,H=1664,928
LANDS="space sky grove town canyon wetlands reef polar orchard mountains savanna desert waterfall jungle canopy".split()
def rd(p,m='RGB'): return np.asarray(Image.open(p).convert(m)).astype(np.float32)
def painting(l):
    p=f'{R}public/sprites/lands/{l}/map.webp'
    if os.path.exists(p): return rd(p)
    im=Image.open(f'{R}public/sprites/jungle/map_{"landscape" if l=="jungle" else "canopy"}_wide.webp').convert('RGB')
    return np.asarray(im.crop((576,144,576+W,144+H))).astype(np.float32)
def f(l,n,m='RGB'): return rd(f'{R}godot/assets/lands/{l}/{n}',m)
