from evid import *; import json
P='/mnt/project-files/k5-plan/land-grade-map.json'; rows=json.load(open(P)); V={'K':'Kept','C':'Changed','R':'Redone','N':'New'}
for r in rows:
    x=X[(r['place'],r['grade'])]; r.update(child_thinks=x['think'],research_check=V[x['v']],change=x['change'],evidence=[EV[c][1] for c in x['codes']],evidence_strength=strength(r['place'],r['grade']))
json.dump(rows,open(P,'w'),indent=1,ensure_ascii=False)
K={(r['place'],r['grade']):r for r in rows}
open('rows2.txt','w').write('\n'.join(l+'|'+'|'.join([(r:=K[(l.split('|')[1],l.split('|')[3])])['child_thinks'],('REDONE: ' if r['research_check']=='Redone' else '')+(r['change'] or 'keep'),r['evidence_strength']+': '+', '.join(r['evidence'])]) for l in open('rows.txt').read().split('\n')))
c=open('check.md').read().replace("Where will Echo be if she goes behind the log?","Where will Echo be after flying behind the log?"); open('check.md','w').write(c)
