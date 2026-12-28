import json,re,runpy
ns=runpy.run_path('check.py'); L=ns['L']; mc=ns['mc']; sc=ns['sc']
ST={'G':'Plays today','W':'Plays in the web version','C':'Designed, not built','N':'New','R':'Getting ready','X':'New, getting ready'}
def nat(c):
    if c.startswith('ELA'): return None
    if re.match(r'(K-2|3-5|[K1-5])-[A-Z]',c): return 'WA only' if 'ESE' in c else c
    return 'WA only' if '.DS.' in c else c
subj={'Jungle':'Math','Reef':'Math','Sky Isles':'Math','Desert':'Math','Mountains':'Math','Savanna':'Math','Polar Ice':'Math','Starlit Space':'Science','Word Waterfall':'Reading','Alphabet Orchard':'Reading','Storybook Town':'Reading','Discovery Grove':'Science','Tinker Canyon':'Science','Rainy Wetlands':'Science'}
def comp(codes):
    # join codes that share a stem
    out=[];
    for c in codes:
        m=re.match(r'^(.*?[.\-])(\d+[a-z]?|[a-z])$',c); 
        if m and out and out[-1][0]==m[1]: out[-1][1].append(m[2])
        else: out.append([m[1],[m[2]]] if m else [c,[]])
    return ', '.join(a+'/'.join(b) for a,b in out)
from acts import A
from map import BUILDS
src=open('/tmp/lands_br.ts').read()
blk=re.split(r'\n\s+id: "(\w+)",',src); names={}
C={m[1]:m[2] for m in re.finditer(r'const (\w+)[^=]*= \{\s*\n?\s*cast: "(\w+)"',src)}
for i in range(1,len(blk)-1,2):
    b=blk[i+1]; n=re.search(r'name: "([^"]+)"',b); c=re.search(r'cast: "(\w+)"|guide\(cast\((\w+)',b)
    if n and c: names[n[1]]=c[1] or C[c[2]]
names.update({'Banana Grove':'beaker','Lily Pond':'rhythm','Tower Cliffs':'atlas','Seesaw River':'pixel'})
import os
an=json.loads(os.popen('cd /home/user/src/wonderlings && git show origin/claude/cool-mayer-anbxg7:godot/data/animals.json').read())
def who(p): v=an[names[p]]; return f"{v['name']} the {v['species']}"
order=list(subj)
u=["# Every activity and its teacher","","Every activity, the animal that teaches it, and what that animal does on screen. A * marks a play board that has to be built.",""]
for l in order:
    u+=[f"## {l} ({subj[l]})","","| Teacher | Place | Grade | What the child learns | What the animal does | Board |","| --- | --- | --- | --- | --- | --- |"]
    ps=[]; [ps.append(r['place']) for r in L if r['land']==l and r['place'] not in ps]
    for p in ps:
        for r in sorted([r for r in L if r['land']==l and r['place']==p],key=lambda r:'K12345'.index(r['grade'])):
            b,x=A[(p,r['grade'])]; b=', '.join((q[1:]+' *') if q.startswith('*') else q for q in b.replace('Clock, ruler and scale','Clock; ruler; scale').split(', ')).replace('Clock; ruler; scale','Clock, ruler and scale')
            u.append(f"| {who(p)} | {p} | {r['grade']} | {r['skill']} | {x} | {b} |")
    u.append("")
open('acts.md','w').write('\n'.join(u).strip()+'\n'); print('acts.md',len('\n'.join(u)))
t=["# Every land, place and skill","",
 "Each line is one thing a child learns. \"Getting ready\" lines borrow a skill whose own home is another land, or have no standard of their own at that grade. \"Plays today\" can mean only part of the line plays: Banana Grove counts to 20 so far, not 100.",""]
for l in order:
    rd=subj[l]=='Reading'
    t+= [f"## {l} ({subj[l]})","","| Grade | Place | What the child learns | Washington 2026 |"+("" if rd else " National |")+" Status |","| --- | --- | --- | --- | --- |"+("" if rd else " --- |")]
    for r in sorted([r for r in L if r['land']==l],key=lambda r:'K12345'.index(r['grade'])):
        n=[x for x in map(nat,r['codes']) if x]; ws='WA only' in n; n=[x for x in n if x!='WA only']
        t.append(f"| {r['grade']} | {r['place']} | {r['skill']} | {comp(r['wa']) or 'none'} |{'' if rd else ' '+(comp(n) or 'none')+' |'} {ST[r['status']]} |")
    t.append("")
t+=["National codes are left out for the reading lands because Washington renumbered its reading standards and dropped the old codes. Data science (DS) and environment (ESE) standards exist only in Washington."]
open('skills.md','w').write('\n'.join(t)); print(len('\n'.join(t)))
rows=[dict(land=r['land'],subject=subj[r['land']],place=r['place'],grade=r['grade'],skill=r['skill'],id=r['id'],wa=r['wa'],national=[x for x in map(nat,r['codes']) if x and x!='WA only'],status=ST[r['status']],teacher=names[r['place']],board=A[(r['place'],r['grade'])][0].replace('*',''),builds_on=BUILDS.get(r['id'],None),animal_does=A[(r['place'],r['grade'])][1]) for r in L]
json.dump(rows,open('/mnt/project-files/k5-plan/land-grade-map.json','w'),indent=1,ensure_ascii=False)
from collections import Counter
for g in 'K12345':
    c=Counter(r['status'] for r in L if r['grade']==g); print(g,c['G']+c['W'],c['C'],c['N']+c['X'],c['R'])
open('rows.txt','w').write('\n'.join(f"{r['land']}|{r['place']}|{names[r['place']]}|{r['grade']}|{r['id']}|{r['skill']}|{' '.join(r['wa'])}|{A[(r['place'],r['grade'])][0]}|{A[(r['place'],r['grade'])][1]}" for r in L))
from collections import Counter as K
n=K(names[r['place']] for r in L); print('animals teaching',len(n),'activities',len(L),'most',n.most_common(4))
act_sheets=sum(-(-v//5) for v in n.values()); print('activity frames',5*len(L),'sheets',act_sheets,'reaction frames',50*67,'sheets',134,'new total',5*len(L)+3350,act_sheets+134)
print('Dec10 extra loops sheets',53*2,'Dec25 extra base frames',53*67,'sheets',53*3); print(len(open('rows.txt').read()))
