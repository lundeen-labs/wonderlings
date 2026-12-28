"""prompts.py: the painting orders. One order = one 5x5 sheet (25 frames) of one animal, painted at 4K.
Each animal has these sheets: rest, touch, teach, show, cheer, idle (its own routine), signature (its own trick), acts (its activities).
usage: python3 prompts.py <animal> <sheet>  -> prints the order; import PROMPT(animal, sheet)"""
import json,sys
W='/home/claude/w/main'
spec={a['id']:a for l in json.load(open(W+'/docs/product/chibi-spec.json')) for a in l['animals']} if isinstance(json.load(open(W+'/docs/product/chibi-spec.json')),list) else {a['id']:a for l in json.load(open(W+'/docs/product/chibi-spec.json'))['lands'] for a in l['animals']}
ACT={}
for r in json.load(open('/mnt/project-files/k5-plan/land-grade-map.json')): ACT.setdefault(r['teacher'],[]).append(r)
# what each animal looks like in the Dec 10 art, in words, and how it moves (limb, stance). Only what the reference shows.
LOOK=dict(
 beaker=('a small orange monkey with a big round head, a tuft of hair, round ears, a peach face, round goggles with orange lenses pushed up on the forehead, an open white lab coat and one long curled tail','hand','stands on two feet'),
 rhythm=('a mint green tree frog with a very big head, two big eyes on top, a cream belly, a few dark spots on the forehead and pink cheeks','front foot','sits like a frog, on the ground, with no lily pad and nothing under it'),
 atlas=('a round purple gorilla with a peach face, peach belly, small ears and big soft hands','hand','stands on two short legs'),
)
COMMON="""Make one sprite sheet for a children's learning game: a grid of exactly 5 columns and 5 rows, 25 frames, on a fully transparent background.
The attached picture is the character: {look}. Every frame shows this same character, drawn in the same style as the picture: chibi, big head, soft painted shading, warm dark brown outline of even thickness, glossy eyes.

Rules for every frame
- Same character every time: same colours, same markings, same clothes and accessories, same proportions, same head size, same outline. Nothing is added or lost between frames.
- The character {stance}. It is the same size in every frame and its feet rest on the same ground line in each row, in the middle of its cell. It keeps clear empty space on all four sides, so nothing touches or crosses into the next cell.
- It faces the viewer, as in the picture, unless a frame says otherwise. Correct anatomy: the right number of arms, legs, fingers, eyes, ears and tails.
- No text, no numbers, no letters, no grid lines, no frames, no shadows on the ground, no motion lines, no effects, no scenery. Only the character{props}.
- Neighbouring frames change by a small, smooth step, like frames of hand-drawn animation.

The 25 frames, left to right, top row first. Each row is one short move.
{frames}"""
def rows(*r): return '\n'.join(f'Row {i+1}, {t}: '+' '.join(f'({i*5+j+1}) {s}.' for j,s in enumerate(f)) for i,(t,f) in enumerate(r))
def SHEET(a,s):
    L=LOOK[a][1]
    if s=='touch': return rows(
     ('the child touches the screen',['resting, looking at the viewer with a small smile','ears or head perk up, eyes wide, a happy surprise','leans a little to its left, the viewer\'s right, eyes looking down to that side at something small','leans closer to it, curious, mouth a little open','back to resting, eyes bright, small smile']),
     ('the child picks something up and it watches it go',['resting, eyes looking down to the viewer\'s left','eyes and head follow, looking up to the viewer\'s left','eyes and head follow, looking straight up','eyes and head follow, looking up to the viewer\'s right','eyes and head follow, looking down to the viewer\'s right']),
     ('something lands in place and it nods',['resting, looking at the viewer','head lifted a little, eyebrows up','head dipped in a nod, eyes half closed, warm smile','head lifted again, bigger smile',f'one {L} raised in a small, happy, open wave of approval']),
     ('try again, kindly, never sad',['resting, head tilted a little, thinking',f'one {L} on its chin, eyes looking up, thinking','eyebrows up, a small new idea, mouth a little open',f'one {L} held out open toward the viewer, inviting, kind smile','both arms open, encouraging smile']),
     ('the child tickles it and it giggles',['resting, surprised, looking down at its own belly','eyes squeezed shut, starting to laugh, shoulders up',f'laughing with an open mouth, both {L}s on its belly','laughing, leaning the other way, eyes shut','wiping one eye, happy, catching its breath']))
    raise SystemExit('no such sheet yet')
def PROMPT(a,s): 
    look,limb,stance=LOOK[a]; return COMMON.format(look=look,stance=stance,props='',frames=SHEET(a,s))
if __name__=='__main__': print(PROMPT(*sys.argv[1:3]))
