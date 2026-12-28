"""orders.py: writes the painting order for every sheet of every animal (67 x 8) from animals.py.
python3 orders.py                  -> prompts/<animal>-<sheet>.txt, list.json (the exact painting list)
python3 orders.py pack a b c out.json -> one file for the page runner: orders and first reference pictures"""
import os,sys,json,base64,io
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from animals import A
HD=os.path.dirname(HERE); SHEETS=['rest','touch','teach','show','cheer','idle','sig','acts']
COMMON="""Make one sprite sheet for a children's learning game: a grid of exactly 5 columns and 5 rows, 25 frames, on a fully transparent background.
The attached picture is the character: {look}. Every frame shows this same character, drawn in the same style as the picture: chibi, big head, soft painted shading, warm dark brown outline of even thickness, glossy eyes.

Rules for every frame
- Same character every time: same colours, same markings, same clothes and accessories, same proportions, same head size, same outline. Nothing is added or lost between frames.
- The character {stance}. It is the same size in every frame and rests on the same ground line in each row, in the middle of its cell. It keeps clear empty space on all four sides, so nothing touches or crosses into the next cell.
- It faces the viewer, as in the picture, unless a frame says otherwise. A tail, or anything else seen on one side of the body in the picture, stays on that same side in every frame that faces the viewer. Correct anatomy: the right number of limbs, wings, fingers, eyes, ears and tails.
- No text, no numbers, no letters, no question marks, no grid lines, no boxes, no shadows on the ground, no motion lines, no sparkles, no effects, no scenery. Only the character, and a prop only in the frames that name it. A prop looks the same in every frame that shows it. Things the frames only hint at, like "something", are never drawn.
- Neighbouring frames change by a small, smooth step, like frames of hand-drawn animation.

The 25 frames, left to right, top row first.
{frames}"""
def rows(R): return 'Each row is one short move.\n'+'\n'.join(f'Row {i+1}, {t}: '+' '.join(f'({i*5+j+1}) {s}.' for j,s in enumerate(f)) for i,(t,f) in enumerate(R))
REST='looking at the viewer, small closed smile, body relaxed'
def flow(beats,rest=True):
    n=len(beats); a=2 if rest else 1; b=24 if rest else 25; t=[]; tot=b-a+1; s=a
    for i,x in enumerate(beats):
        e=a+round(tot*(i+1)/n)-1; t.append(f'Frames {s} to {e}: {x}.'); s=e+1
    return 'One continuous move over all 25 frames, in reading order. '+' '.join(t)+(f' Frame 1 and frame 25 are the same resting pose, with no prop: {REST}.' if rest else '')
def frames(a,s):
    q=A[a]; L=q['limb']; B='both '+(L+'s' if not L.endswith('foot') else L.replace('foot','feet')); two=B
    fly=q['kind'] in('fish','whale'); up='rises up' if fly else 'pushes off the ground'
    if s=='rest': return rows([
     ('breathing, very small changes',[f'resting, {REST}','breathing in, chest a little fuller','full breath, a tiny bit taller','breathing out, back to resting','the same, eyes gently closed in a blink']),
     ('only the eyes move, the body stays exactly the same',['resting, eyes half closed',"resting, eyes looking to the viewer's left","resting, eyes looking to the viewer's right",'resting, eyes looking up','resting, eyes looking down']),
     ('talking, only the mouth or beak changes, the body stays exactly the same',['closed as for the sound M','a little open as for S','open as for E in bed','wide open as for AH','a little rounded as for ER']),
     ('calling the child, friendly',['mouth or beak in a small round shape as for OO, body resting','leans forward a little, eyebrows up',f'one {L} raised, waving hello','the wave at its other side',f'one {L} pointing gently down in front of it, smiling']),
     ('its own little habit',['resting, looking to one side, humming','bounces up a little, eyes bright','lands softly, smile','stretches up tall, happy yawn',f'back to resting, {REST}'])])
    if s=='touch': return rows([
     ('the child touches the screen',['resting, looking at the viewer with a small smile','perks up, eyes wide, a happy surprise',"leans a little to the viewer's right, eyes looking down to that side at something small",'leans closer to it, curious, mouth a little open','back to resting, eyes bright, small smile']),
     ('the child picks something up and it watches it go, only the head and eyes move',["looking down to the viewer's left","looking up to the viewer's left",'looking straight up',"looking up to the viewer's right","looking down to the viewer's right"]),
     ('something lands in place and it nods',['resting, looking at the viewer','head lifted a little, eyebrows up','head dipped in a nod, eyes half closed, warm smile','head lifted again, bigger smile',f'one {L} raised in a small, happy, open wave of approval']),
     ('try again, kindly, never sad',['resting, head tilted a little, thinking',f'one {L} on its chin, eyes looking up, thinking','eyebrows up, a small new idea, mouth a little open',f'one {L} held out open toward the viewer, inviting, kind smile',f'{two} held open, encouraging smile']),
     ('the child tickles it and it giggles',['resting, surprised, looking down at its own belly','eyes squeezed shut, starting to laugh, shoulders up',f'laughing with an open mouth, {two} on its belly','laughing, leaning the other way, eyes shut','happy, catching its breath, one eye open'])])
    if s=='teach': return rows([
     (f'pointing with one {L}, eyes looking where it points',["pointing to the viewer's left","pointing up to the viewer's left",'pointing straight up',"pointing up to the viewer's right","pointing to the viewer's right"]),
     ('giving a hint',['resting, looking down at something in front of it, thinking',f'one {L} on its chin, eyes up',f'one {L} raised, eyebrows up: an idea',f'leans in, one {L} beside its mouth, sharing a secret','nods, warm smile']),
     ('your turn',['resting, looking at the viewer',f'one {L} on its own chest',f'that {L} moves out toward the viewer, open',f'{two} held out toward the viewer, inviting',f'{two} together in front of it, waiting, kind smile']),
     ('waiting patiently while the child thinks',['resting, calm, looking down at something in front of it','head tilted to one side, curious','leans to the other side, humming','looks at the viewer, eyebrows up, encouraging','small nod, no hurry']),
     ('writing in its notebook',['holds a small closed blue notebook',f'opens the notebook, a yellow pencil in the other {L}','writes, looking down at the page','writes, tongue out a little, concentrating','holds the open blank notebook out to the viewer, proud'])])
    if s=='show': return rows([
     ('welcome',['leans forward, eyes wide, delighted',f'{two} go up, big open smile',f'waves with one {L}, tilted to one side',f'waves with the same {L}, tilted to the other side',f'opens {two} for a hug, eyes happily closed']),
     ('showing how, step by step',[f"one {L} reaches to the viewer's left and picks something up, the thing itself is not drawn",f'that {L} moves across in front of its chest',f"the {L} lowers on the viewer's right",f'the {L} opens and lets go, eyes on the spot',f'looks at the viewer, that {L} still open: see?']),
     ('a slow calm breath, part one',[f'calm, {two} on its belly, eyes open','eyes closing, starting to breathe in','breathing in slowly, chest rising, eyes closed','full breath, shoulders up, peaceful','holds the breath, peaceful smile']),
     ('a slow calm breath, part two',['starts to breathe out, mouth a little rounded','breathing out slowly, shoulders dropping','almost empty, relaxed','relaxed, eyes opening, soft smile',f'one {L} on its heart, looking kindly at the viewer']),
     ('you can do it',['resting, looking at the viewer, warm','leans forward a little, eyebrows up',f'one {L} lifted, a small brave cheer',f'that {L} goes up high, bright smile',f'{two} up in an open cheer'])])
    if s=='cheer': return rows([
     ('a small cheer',['resting, eyes lighting up',f'{two} come together, about to clap','claps, eyes shut with joy',f'{two} apart again, open smile','claps again, tilted to one side']),
     ('a jump for joy',[f'crouches, {two} back',f'{up}, {two} swinging up',f'high in the air, {two} up, big open smile',f'coming down, {two} out','lands softly, laughing']),
     ('a happy dance, part one',[f"leans to the viewer's left, {two} to that side",'back to the middle, bouncing',f"leans to the viewer's right, {two} to that side",f'back to the middle, {two} up','shakes its hips, eyes shut, singing']),
     ('a happy dance, part two, one full turn',["starts to turn, body facing the viewer's right",'seen from behind, still turning',"still turning, body facing the viewer's left",f'faces the viewer again, {two} wide, laughing',f'final pose: one {L} up high, proud']),
     ('it learned something new, proud of the child',['looks up, amazed, mouth open','slow smile, eyes shining',f'{two} point at the viewer: you did that',f'one {L} on its heart, proud, eyes soft',f'stands tall, {two} open to the viewer, glowing smile'])])
    if s=='idle': return flow(q['idle'])
    if s=='sig':
        if q['sig']==['JUGGLE']: return 'One continuous juggling trick over all 25 frames, in reading order, with three yellow bananas. There are exactly three bananas in every frame from 3 to 23, never two, never four. (1) resting, no bananas. (2) reaches behind its back. (3) holds the three bananas together in both arms. (4) one banana in each hand and one banana just above the head. Frames 5 to 14: in each of these frames one banana is in the left hand, one banana is in the right hand and one banana is in the air above the head, at a different height each time, eyes following it, tongue poking out in concentration. (15) one banana in each hand, the third falling beside the tail. (16) one banana in each hand, the curled tail catches the third. (17) looks at the tail, surprised. (18) laughs, one banana in each hand, one in the tail. Frames 19 to 22: gathers the three bananas in both arms and hugs them, proud, eyes shut. (23) holds them behind its back, only their tips showing. (24) no bananas, open hands. (25) resting, no bananas, small closed smile.'
        return flow(q['sig'])
    if s=='acts':
        ac=q['acts']; n=len(ac)
        if n==2: d=[10,10]
        elif n==3: d=[7,7,6]
        elif n in(4,5): d=[5]*n
        else: d=[4]*6
        t=[]; k=1
        for x,m in zip(ac,d): t.append(f'Frames {k} to {k+m-1}, one short act that begins and ends calmly: {x}.'); k+=m
        if n<5: t.append(f"Frames 21 to 25, finished together: (21) looks down at the finished work, pleased. (22) claps. (23) one {L} up high, for a high five with the viewer. (24) leans forward for the high five, laughing. (25) resting, {REST}.")
        if n==6: t.append(f'Frame 25: resting, {REST}.')
        return 'Several short acts, in reading order.\n'+'\n'.join(t)
def order(a,s): return COMMON.format(look=A[a]['look'],stance=A[a]['stance'],frames=frames(a,s))
def ref(a,size=1056):
    from PIL import Image
    d=f'/home/claude/w/main/public/sprites/{a}/idle_01.webp'; i=Image.open(d).convert('RGBA'); b=Image.new('RGBA',i.size,'white'); b.alpha_composite(i)
    f=io.BytesIO(); b.convert('RGB').resize((size,size),Image.LANCZOS).save(f,'WEBP',quality=88); return 'data:image/webp;base64,'+base64.b64encode(f.getvalue()).decode()
if __name__=='__main__':
    if sys.argv[1:2]==['pack']:
        an,out=sys.argv[2:-1],sys.argv[-1]; json.dump(dict(orders={f'{a}-{s}':order(a,s) for a in an for s in SHEETS},refs={a:ref(a) for a in an}),open(out,'w')); print(out,os.path.getsize(out))
    else:
        os.makedirs(HD+'/prompts',exist_ok=True)
        for a in A:
            for s in SHEETS: open(f'{HD}/prompts/{a}-{s}.txt','w').write(order(a,s))
        print(len(A)*len(SHEETS),'orders')
