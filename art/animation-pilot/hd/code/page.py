"""page.py: adds the smooth animals to "All 67 animals moving". Reads /home/user/m (the page as it is), writes index.html, s/<id>/*.webp and s/data.js
python3 page.py beaker rhythm ...   (animals that are finished and checked)"""
import os,sys,json,shutil,math
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); HD=os.path.dirname(HERE); O='/home/user/m'
names=json.loads(open('/home/user/m/names.json').read()) if os.path.exists('/home/user/m/names.json') else {}
LAB=dict(tap='Tap it',tickle='Tickle',welcome='Hello',nod='Yes!',try_again='Try again',your_turn='Your turn',point='Point',hint='A hint',show_how='Show how',you_can_do_it='You can do it',slow_breath='Slow breath',clap='Clap',proud='Proud of you',jump='Jump',dance='Dance',notebook='Notebook',surprise='Amazed',idle='While waiting',signature='Own trick',talk='Talk')
def fit(src,dst,J,q=72):
    im=Image.open(src); os.makedirs(os.path.dirname(dst),exist_ok=True); im.save(dst,quality=q,alpha_quality=85,method=5); return os.path.getsize(dst)
NOT={('beaker','idle')}   # looked at and not good enough to show
def prog():
    """progress, straight from the ledger: the only list that counts"""
    import ledger; D=ledger.load(); C=ledger.counts(D); S={}; W=dict(rest='Resting pose and face',signature='Own trick',idle='While waiting',follow='Watches your finger')
    for r in D['rows']: S.setdefault(r['animal'],{}).setdefault(r['sheet'],[]).append(r)
    CL={'checked':'d','in game':'d','repair':'r','painted':'p','same as':'s'}; TX={'checked':'painted and checked','in game':'in the game','repair':'painted, needs a few more steps','painted':'painted, not checked yet','same as':'made from another movement, no painting needed','to paint':'still to paint','repaint':'painted, turned down, to be painted again'}
    H=[]; 
    for a,X in S.items():
        o=[]; n=0
        for sh,R in X.items():
            st=R[0]['status']; n+=st in('checked','in game','repair','same as'); nm=' and '.join((r['what'].split(':')[0] if r['movement'].startswith('act:') else W.get(r['movement']) or LAB.get(r['movement'],r['movement'])) for r in R); t=f"{nm}: {TX[st]}".replace('"','&quot;')
            o.append(f'<button type="button" data-t="{t}" aria-label="{t}"><i class="sq {CL.get(st,"")}"></i></button>')
        H.append(f'<div class="pr"><div><b>{next(iter(X.values()))[0]["name"]}</b><em>{n} of {len(X)}</em></div><p>{"".join(o)}</p></div>')
    st=C['status']; done=st.get('checked',0)+st.get('in game',0); rep=st.get('repair',0); tot=C['sheets']-C['merged']; todo=C['still_to_paint']; ch=sum(1 for r in D['rows'] if r['old_game_pictures'])
    return f"""<div class="top"><h2>Progress</h2><span>{D['updated']}</span></div>
<div class="bar" role="img" aria-label="{done+rep} of {tot} sheets painted"><i style="width:{max(.6,100*(done+rep)/tot):.2f}%"></i></div>
<ul class="tot"><li><b>{done}</b>painted and checked</li><li><b>{rep}</b>needs a few more steps</li><li><b>{todo:,}</b>still to paint</li><li><b>{tot:,}</b>in all</li></ul>
<p class="lead">One square is one painted sheet: one movement, or two small ones, in 25 steps. Nothing is painted twice, because the painting tool reads this same list before every sheet. All 67 animals already have a full set in the game, 264 pixels and 4 to 8 pictures a movement. These sheets replace it.</p>
<div class="key"><span><i class="sq d"></i>Checked</span><span><i class="sq r"></i>Needs a few more steps</span><span><i class="sq p"></i>Painted, not checked</span><span><i class="sq s"></i>Made from another movement</span><span><i class="sq"></i>Still to paint</span></div>
<p id="progsay" aria-live="polite">Tap a square to see which movement it is.</p><div class="prs" id="prog">{"".join(H)}</div>"""
def main(ids):
    import ledger; D={}; tot=0; OK={(r['animal'],r['movement']):r['status'] in('checked','in game','same as') or r['animal']+':'+r['movement']=='beaker:slow_breath' for r in ledger.load()['rows']}   # only what was looked at and right
    for a in ids:
        J=json.load(open(f'{HD}/moves/{a}/{a}.json'))['moves']; D[a]={}
        for m,j in J.items():
            if m.startswith('test') or m in('look','look_up_down') or (a,m) in NOT or not OK.get((a,m.split('_left')[0].split('_right')[0]),True): continue
            tot+=fit(f"{HD}/moves/{a}/{j['sheet']}",f"{O}/s/{a}/{j['sheet']}",j); D[a][m]=[j['sheet'],j['columns'],j['w'],j['h'],j['x'],j['y'],j['play'],int(j['loop']),j['count']]
    acts={}
    for r in json.load(open('/mnt/project-files/k5-plan/land-grade-map.json')): acts['act:'+r['id']]=[r['place'],r['grade'],r['animal_does']]
    info={r['teacher']:[r['teacher_name'],r['land']] for r in json.load(open('/mnt/project-files/k5-plan/land-grade-map.json'))}
    G=json.load(open(O+'/gallery.json')) if os.path.exists(O+'/gallery.json') else {}; G={a:G[a] for a in sorted(G,key=lambda a:(info[a][1],info[a][0])) if a not in ids}
    # before: the first five-picture versions
    B={}
    for m,(sh,fr,sec) in dict(tap=('touch',[2,3,4,5],[.28,.3,.5,.4]),jump=('cheer',[6,7,8,9,10],[.18,.1,.3,.12,.35]),welcome=('show',[1,2,3,4,5],[.35,.3,.2,.2,.8])).items():
        s=Image.open(f'{HD}/game/beaker/{sh}.webp').convert('RGBA'); at=Image.new('RGBA',(512*len(fr),512)); [at.paste(s.crop(((f-1)%5*512,(f-1)//5*512,(f-1)%5*512+512,(f-1)//5*512+512)),(i*512,0)) for i,f in enumerate(fr)]
        os.makedirs(O+'/s/before',exist_ok=True); at.save(f'{O}/s/before/{m}.webp',quality=80,method=5); B[m]=[f'{m}.webp',len(fr),512,512,-256,-461,sum([[i]*round(x*30) for i,x in enumerate(sec)],[]),0,len(fr)]
    open(O+'/s/data.js','w').write('window.SM='+json.dumps(dict(D=D,B=B,L=LAB,A={k:v for k,v in acts.items() if any(k in d for d in D.values())},I=info,G=G),separators=(',',':'))+';')
    h=open(HD+'/page/base.html').read(); css=open(HD+'/page/smooth.css').read(); body=open(HD+'/page/smooth.html').read().replace('@@PROG@@',prog()); js=open(HD+'/page/smooth.js').read()
    h=h.replace('</style>',css+'</style>',1).replace('<main id="main"></main>',body+'<main id="main"></main>',1).replace('<span id="links" style="display:contents"></span>','<a href="#progress">Progress</a><a href="#smooth">Smooth animals</a><span id="links" style="display:contents"></span>',1).replace('</body>','<script src="s/data.js"></script><script>'+js+'</script></body>',1)
    h=h.replace('<p>Each animal has two loops: what it does while it waits, and its signature action. The first group has been repainted frame by frame in Nano Banana. The rest still show the earlier version.</p>','<p>The animals in the first section are repainted at full size and move smoothly, with new pictures 30 times a second. Tap them and they react. The rest still show the earlier version until their turn comes.</p>')
    open(O+'/index.html','w').write(h); print('page',len(h),'smooth files',tot//10**6,'MB',{a:len(d) for a,d in D.items()})
if __name__=='__main__': main(sys.argv[1:])
