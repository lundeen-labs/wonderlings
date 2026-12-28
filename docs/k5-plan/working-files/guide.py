import json,os,collections
from ties import *; from evid import X
P='/mnt/project-files/k5-plan/land-grade-map.json'; R=json.load(open(P))
an=json.loads(os.popen('git -C /home/user/src/wonderlings show origin/claude/cool-mayer-anbxg7:godot/data/animals.json').read())
who=lambda t:f"{an[t]['name']} the {an[t]['species']}"
GN={'K':'Kindergarten','1':'1st grade','2':'2nd grade','3':'3rd grade','4':'4th grade','5':'5th grade'}; SH={'K':'K','1':'1st','2':'2nd','3':'3rd','4':'4th','5':'5th'}
def src(u):
    if 'practiceguide' in u: return 'federal guide'
    return 'source'
for r in R:
    t=TIE[(r['place'],r['grade'])]; r['evidence_strength']=t['sure']; r['evidence_gap']=t['gap']; r['findings']=t['f']; r['evidence']=[F[k][0] for k in t['f']]; r['teacher_name']=who(r['teacher'])
json.dump(R,open(P,'w'),indent=1,ensure_ascii=False)
json.dump({k:dict(finding=v[0],studied=v[1],link=v[2]) for k,v in F.items()},open('/mnt/project-files/k5-plan/findings.json','w'),indent=1,ensure_ascii=False)
order=[]; [order.append((r['land'],r['subject'])) for r in R if (r['land'],r['subject']) not in order]
def by(land):
    d=collections.OrderedDict(); [d.setdefault(r['teacher'],[]).append(r) for r in R if r['land']==land]
    for v in d.values(): v.sort(key=lambda r:'K12345'.index(r['grade']))
    return d
join=lambda a:a[0] if len(a)==1 else ', '.join(a[:-1])+' and '+a[-1]
cap=lambda s:s[0].upper()+s[1:]
def cite(k):
    f,w,u=F[k]; return f"{f} ([{w}]({u}))."
def subject_tab(s):
    n=[r for r in R if r['subject']==s]; A={r['teacher'] for r in n}
    o=[f'# {s} animals','',f'{len(A)} animals teach {s.lower()} in {sum(1 for l,x in order if x==s)} lands, with {len(n)} activities. Each entry shows what the animal does, what the child has to think about, and the research behind it.','',
       'The research is about teaching methods and skills. No study covers these characters. “How sure” is about the skill at that grade: Strong, Moderate or Thin.','']
    for l,x in order:
        if x!=s: continue
        o+=[f'## {l}','']
        for t,v in by(l).items():
            g=[SH[r['grade']] for r in v]; others=[q for q in('math','reading','science') if q!=s.lower()]
            o+=[f"### {who(t)}, at {v[0]['place']}",'',f"**{s}:** {len(v)} {'activity' if len(v)==1 else 'activities'}, in {join(g)}. **{cap(others[0])}:** none. **{cap(others[1])}:** none.",'',
                '| Activity | On screen | Research behind it | How sure |','| --- | --- | --- | --- |']
            for r in v:
                T_=TIE[(r['place'],r['grade'])]
                o.append(f"| **{GN[r['grade']]}:** {r['skill']} | {an[t]['name']} {r['animal_does']}. The child thinks: “{r['child_thinks']}” | {' '.join(cite(k) for k in T_['f'])} | **{T_['sure']}.** {T_['gap']} |")
            o.append('')
    return '\n'.join(o)
C=collections.Counter(TIE[(r['place'],r['grade'])]['sure'] for r in R)
def overview():
    T=collections.OrderedDict()
    for l,s in order:
        for t,v in by(l).items(): T[t]=(l,s,v)
    one=[t for t,(l,s,v) in T.items() if len(v)==1]
    assert not one,one
    newr=[r for r in R if r['research_check']=='New']; was=[t for t in T if any(r['teacher']==t for r in newr)]; ready=[r for r in newr if not r['wa']]; assert len(was)==23
    ns=collections.Counter(s for l,s,v in T.values())
    o=['# Animal guide','',
    f"All 67 animals are here, land by land, with each one’s activities and the research behind them. The full entries are in the Math animals, Reading animals and Science animals tabs.",'',
    'Each place’s own animal teaches there, and each animal keeps one subject.','',
    '## What each animal has','',
    f"- **One subject each:** {ns['Math']} animals teach math, {ns['Reading']} teach reading and {ns['Science']} teach science. No animal teaches two.",
    f"- **At least two activities each:** the 23 animals that had only one now have three: {join([an[t]['name'] for t in was])}. That added {len(newr)} activities in the same subjects, 40 of them in 2nd to 5th grade, where there was least to do.",
    f"- **Six have no standard of their own at that grade:** {join([an[r['teacher']]['name']+' in '+GN[r['grade']].replace('Kind','kind') for r in ready])}. They’re extras that never hold a child back.",
    '- **Every grade is covered by the land, not by each animal.** A child who picks an animal with nothing at their level gets its closest activity, the easier one first.','',
    '## Does the research cover every subject and grade?','',
    f"Mostly, but not evenly. Of the {len(R)} activities, {C['Strong']} rest on strong research, {C['Moderate']} on moderate and {C['Thin']} on thin.",'',
    '| Grade | Math: strong, moderate, thin | Reading: strong, moderate, thin | Science: strong, moderate, thin |','| --- | --- | --- | --- |']
    cc=collections.Counter((r['subject'],r['grade'],TIE[(r['place'],r['grade'])]['sure']) for r in R)
    for g in 'K12345': o.append(f"| {GN[g]} | "+' | '.join(', '.join(str(cc[(s,g,x)]) for x in('Strong','Moderate','Thin')) for s in('Math','Reading','Science'))+' |')
    o+=['','- **Math:** strong for numbers, adding, taking away, times, division, story problems and fractions. Thin for weight, time, money, graphs, angles and most measuring. The federal math guide found no studies on shapes or graphs that met its standards.',
    '- **Reading:** strong work in every grade, first in sounds and letters, then word parts and making sense of a text. Moderate for handwriting, joining sentences, building paragraphs and working out new words. Thin for rhyming, sayings and poems.',
    '- **Science:** no strong rating anywhere, because I found no federal guide for elementary science. Third grade is best covered. Kindergarten, 1st and 5th are thinnest. New activities on shadows, the moon, the sun’s path, melting, heat and what plants are made of rest on small studies, so they’re thin too.','',
    '**What the words mean**','',
    '- **Strong:** a federal guide rates the teaching method strong, and it covers this skill.',
    '- **Moderate:** a federal guide rates it moderate, or a study with a comparison group tested this skill near this age.',
    '- **Thin:** only small studies, studies at other ages, or no study of this skill that I could find.','',
    'Thin doesn’t mean wrong. Nearly all of those activities are there because Washington’s standards ask for the skill. They follow the closest finding, and they should be the first ones tried with real children.','',
    '## All 67 animals','']
    for l,s in order:
        o+=[f'### {l} ({s})','','| Animal | Place | Activities, by grade | How sure |','| --- | --- | --- | --- |']
        for t,v in by(l).items():
            q=collections.Counter(TIE[(r['place'],r['grade'])]['sure'] for r in v)
            o.append(f"| **{who(t)}** | {v[0]['place']} | "+'; '.join(f"{SH[r['grade']]}: {r['skill']}" for r in v)+' | '+', '.join(f"{q[x]} {x.lower()}" for x in('Strong','Moderate','Thin') if q[x])+' |')
        o.append('')
    return '\n'.join(o)
open('g_over.md','w').write(overview())
for s in('Math','Reading','Science'): open(f'g_{s.lower()}.md','w').write(subject_tab(s))
# activity check tab with corrected ratings
c=['# Every activity, checked against research','',
f"The first 158 were checked: 46 stay as they were, 106 change and 6 are redone. The {len(R)-158} added later were built from the research. Every one now has a question the child has to reason about, not only answer.",'',
f"**The ratings were corrected later on December 26.** The first version rated the teaching method only. These rate whether the skill itself was studied, so many shape, measuring, time, graph and science activities dropped. Now {C['Strong']} are strong, {C['Moderate']} moderate and {C['Thin']} thin. The Animal guide has the research behind each one.",'']
V={'Kept':'Kept as it was'}
for l,s in order:
    c+=[f'## {l} ({s})','','| Place | Grade | What the child has to think about | What changed | How sure |','| --- | --- | --- | --- | --- |']
    ps=[]; [ps.append(r['place']) for r in R if r['land']==l and r['place'] not in ps]
    for p in ps:
        for r in sorted([r for r in R if r['place']==p],key=lambda r:'K12345'.index(r['grade'])):
            ch='**New.**' if r['research_check']=='New' else ('**Redone.** ' if r['research_check']=='Redone' else '')+(r['change'] or 'Kept as it was')
            c.append(f"| {p} | {r['grade']} | {r['child_thinks']} | {ch} | **{r['evidence_strength']}.** {r['evidence_gap']} |")
    c.append('')
open('check.md','w').write('\n'.join(c))
# research tab: fix two rows, then every finding with the animals that use it
t=open('research.md').read().split('\n## Every finding')[0].rstrip()
t=t.replace("| Strong for all six | K to 6th, children struggling with math |","| Strong for all six, but only for whole numbers, fractions and decimals. It found no studies on shapes or graphs that met its standards | K to 6th, children struggling with math |")
use=collections.defaultdict(list); [use[k].append((an[r['teacher']]['name'],r['subject'])) for r in R for k in TIE[(r['place'],r['grade'])]['f']]
t+='\n\n## Every finding, and the animals that use it\n\n'
grp={'Math':[], 'Reading':[], 'Science':[]}
for k in F: grp[collections.Counter(s for n,s in use[k]).most_common(1)[0][0]].append(k)
for s,ks in grp.items():
    t+=f'### {s}\n\n| Finding | Who was studied | Animals that use it |\n| --- | --- | --- |\n'
    for k in ks: t+=f"| [{F[k][0]}]({F[k][2]}) | {F[k][1]} | {', '.join(dict.fromkeys(n for n,_ in use[k]))} |\n"
    t+='\n'
open('research2.md','w').write(t)
K={(r['place'],r['grade']):r for r in R}
out=[]
for l in open('rows.txt').read().split('\n'):
    f=l.split('|'); r=K[(f[1],f[3])]; out.append(l+'|'+'|'.join([r['child_thinks'],'NEW, builds on '+(r['builds_on'] or 'nothing earlier') if r['research_check']=='New' else ('REDONE: ' if r['research_check']=='Redone' else '')+(r['change'] or 'keep'),f"{r['evidence_strength']}: {' '.join(r['findings'])}"+(f" ({r['evidence_gap']})" if r['evidence_gap'] else '')]))
open('rows2.txt','w').write('\n'.join(out))
