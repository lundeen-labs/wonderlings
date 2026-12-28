"""ledger.py: the one list of what is painted and what is not. Only this file decides what gets painted.
ledger.json / ledger.csv: one row for each animal and movement.
  python3 ledger.py build            make or refresh the rows (keeps every status and note already written)
  python3 ledger.py counts           have, reusable, still to make
  python3 ledger.py next [n] [animal...]   the next sheets to paint, in order
  python3 ledger.py mark <animal-sheet> <status> [note]
Status: to paint | painted (saved, not looked at) | checked (looked at, good) | repair (good apart from the note) | repaint (turned down, paint again) | same as (uses another movement) | in game (at the new quality)
Rule: read this before every sheet. A sheet that is painted, checked, repair, same as or in game is never painted again. take.py writes the row as soon as a sheet is saved."""
import os,sys,json,csv,time
HERE=os.path.dirname(os.path.abspath(__file__)); HD=os.path.dirname(HERE); P=HD+'/ledger.json'; OLD='/home/claude/w/main/public/sprites'
OPEN=('to paint','repaint')
OLDNAME=dict(idle='idle',tap='attention',welcome='welcome',hint='hint',you_can_do_it='encourage',try_again='support',show_how='demonstrate',point='gesture',jump='celebrate1',dance='celebrate2',proud='celebrate3',rest='mouth')
# two movements that are really the same one: the second is played from the first
SAME={('rhythm','act1'):('jump','it hops up, lands facing the child and waits: the jump, then the eyes look up'),
      ('gracie','act3'):('act1','it looks one way, then the other, then leaps to the side: the two looks from the resting sheet, then the leap from this animal\'s first activity')}
def load(): return json.load(open(P)) if os.path.exists(P) else dict(rows=[])
def save(D):
    D['updated']=time.strftime('%Y-%m-%d %H:%M UTC',time.gmtime()); t=P+'.tmp'; json.dump(D,open(t,'w'),indent=0); os.replace(t,P)
    with open(HD+'/ledger.csv','w',newline='') as f:
        w=csv.writer(f); k=['animal','name','land','movement','what','sheet','status','sheet_file','game_file','pictures','height_px','old_game_pictures','old_loop_pictures','note']; w.writerow(k); [w.writerow([r.get(x,'') for x in k]) for r in D['rows']]
def sheets(D):
    S={}
    for r in D['rows']: S.setdefault(r['animal']+'-'+r['sheet'],[]).append(r)
    return S
def status(D=None): D=D or load(); return {k:v[0]['status'] for k,v in sheets(D).items()}
def may_paint(key,D=None): return status(D).get(key) in OPEN
def mark(key,st,note=None):
    D=load(); R=sheets(D).get(key)
    if not R: return False
    for r in R:
        r['status']=st
        if note is not None: r['note']=note
        f=f"raw/{key}.webp"; r['sheet_file']=f if os.path.exists(f'{HD}/{f}') else r.get('sheet_file','')
    save(D); return True
def game(r):
    p=f"{HD}/moves/{r['animal']}/{r['animal']}.json"
    if not os.path.exists(p): return
    J=json.load(open(p)); m=r['movement'] if r['movement']!='rest' else 'breathe'; j=J['moves'].get(m)
    if j and J.get('size',0)>=820: r['game_file']=f"moves/{r['animal']}/{j['sheet']}"; r['pictures']=j['count'] if r['movement']!='rest' else sum(J['moves'][x]['count'] for x in('blink','look','look_up_down','breathe','talk') if x in J['moves']); r['height_px']=J['moves']['breathe']['h'] if 'breathe' in J['moves'] else j['h']
def build():
    sys.path.insert(0,HERE); from moves import NAMES,ACT; import glob
    K=json.load(open('/mnt/project-files/k5-plan/land-grade-map.json')); info={r['teacher']:(r['teacher_name'],r['land']) for r in K}; D=load(); have={(r['animal'],r['movement']):r for r in D['rows']}; rows=[]
    for a,s in json.load(open(HD+'/list2.json')):
        if s.startswith('act'): q=ACT[a][int(s[3:])-1]; M=[('act:'+q['id'],('Kindergarten' if q['grade']=='K' else f"Grade {q['grade']}")+', '+q['place']+': '+q['animal_does'])]
        else: M=[(x,'') for x in (NAMES.get(s) or ('rest',))]
        for m,what in M:
            r=dict(animal=a,name=info[a][0],land=info[a][1],movement=m,what=what,sheet=s,status='to paint',sheet_file='',game_file='',pictures=0,height_px=0,note=''); r.update({k:v for k,v in have.get((a,m),{}).items() if k in('status','sheet_file','game_file','pictures','height_px','note')})
            if (a,s) in SAME: r['status']='same as'; r['note']='uses '+SAME[(a,s)][0]+': '+SAME[(a,s)][1]
            o=OLDNAME.get(m); r['old_game_pictures']=len(glob.glob(f'{OLD}/{a}/{o}_*.webp'))+(len(glob.glob(f'{OLD}/{a}/blink*')) if m=='rest' else 0) if o else 0
            l=f"/mnt/project-files/animation-pilot/{a}/{a}-{m}-sheet-12fps.json"; r['old_loop_pictures']=json.load(open(l))['frames'] if m in('idle','signature') and os.path.exists(l) else 0
            game(r); rows.append(r)
    D['rows']=rows; D['rule']=__doc__; D['replaced']=[dict(what='5,739-picture repaint queue, scripts/sprites/repaint_chibi.ps1 and .sh on branch claude/cool-mayer-anbxg7',status='replaced, do not run',why='it paints the same 67 animals again; no finished picture of it is in the branch'),dict(what="Beaker's first set (raw/beaker-touch, teach, show, cheer, idle, sig, acts)",status='replaced, do not use in the game',why='4 or 5 pictures a movement'),dict(what='134 idle and signature loops in animation-pilot/<animal>',status='on the page until the new ones are in',why='300 pixels high, moved in code from a few poses')]
    save(D); return D
def counts(D=None):
    D=D or load(); S=sheets(D); c={}
    for k,v in S.items(): c[v[0]['status']]=c.get(v[0]['status'],0)+1
    todo=sum(c.get(x,0) for x in OPEN); return dict(sheets=len(S),movements=len(D['rows']),status=c,merged=c.get('same as',0),have=sum(c.get(x,0) for x in('painted','checked','repair','in game')),still_to_paint=todo)
if __name__=='__main__':
    c=sys.argv[1:2] or ['counts']
    if c==['build']: print(counts(build()))
    elif c==['next']:
        n=int(sys.argv[2]) if len(sys.argv)>2 else 20; an=sys.argv[3:]; print(*[k for k,s in status().items() if s in OPEN and (not an or k.split('-')[0] in an)][:n])
    elif c==['mark']: print(mark(sys.argv[2],sys.argv[3],' '.join(sys.argv[4:]) or None))
    else: print(json.dumps(counts(),indent=1))
