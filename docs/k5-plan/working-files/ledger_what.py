"""Changes only the "what" words of the activity rows in the painting ledger, with the ledger's own load and save.
Rows are matched by animal and act number (act1 is the animal's first activity in land-grade-map.json), because one animal can teach the same skill in two grades.
python3 -B ledger_what.py [land]"""
import sys,json; sys.dont_write_bytecode=True
from collections import defaultdict
C='/mnt/project-files/animation-pilot/hd/code'; sys.path.insert(0,C); import ledger
OLD='--old' in sys.argv; land=' '.join(a for a in sys.argv[1:] if a!='--old')
def want(p):
    K=json.load(open(p)); c=defaultdict(int); W={}
    for q in K:
        c[q['teacher']]+=1; W[(q['teacher'],f"act{c[q['teacher']]}")]=('act:'+q['id'],('Kindergarten' if q['grade']=='K' else f"Grade {q['grade']}")+', '+q['place']+': '+q['animal_does'],q['land'])
    return W
W=want('/mnt/project-files/k5-plan/land-grade-map.json'); O=want('/home/user/k5_before_p6/lgm_old.json')
D=ledger.load(); before=json.loads(json.dumps(D)); n=0; bad=[]; seen=0
for r in D['rows']:
    if not r['movement'].startswith('act:'): continue
    m,w,l=W[(r['animal'],r['sheet'])]; seen+=1
    assert m==r['movement'],(r,m)
    if land and l!=land: continue
    if r['what']!=w:
        if r['status'] not in ('to paint','same as'): bad.append((r['animal'],r['sheet'],r['status'])); continue
        if r['what']!=O[(r['animal'],r['sheet'])][1]: print('was not the old text:',r['animal'],r['sheet'],r['what'])
        r['what']=w; n+=1
assert seen==204 and len(D['rows'])==len(before['rows']); assert all({k:v for k,v in a.items() if k!='what'}=={k:v for k,v in b.items() if k!='what'} for a,b in zip(D['rows'],before['rows']))
print('rows',seen,'changes',n,'already started',bad)
if n:
    now=ledger.load(); assert now==before,'someone else wrote it, run again'; ledger.save(D)
