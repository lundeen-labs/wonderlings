"""actcheck.py: do the activity prompts carry the plan's present wording? Run before the first act sheet of a night."""
import sys,json,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from animals import A,RAW; from moves import order,sheets; import ledger
R={(r['animal'],r['sheet']):r for r in json.load(open('/mnt/project-files/k5-plan/act-beats.json'))}; W={r['animal']+'-'+r['sheet']:r for r in ledger.load()['rows']}
old={l.split('|')[0]:[x.strip() for x in l.split('|')[5].split(';')] for l in RAW.strip().splitlines()}; bad=n=0
for a in A:
    for s in sheets(a):
        if not s.startswith('act'): continue
        n+=1; o=order(a,s); r=R.get((a,s)); was=old[a][int(s[3:])-1]
        if r:
            for t,ok in(('new wording missing',all(p.strip() in o for p in r['painter_beat'].split(', then '))),('old wording left',was==r['painter_beat'] or was not in o),('ledger differs',r['line'] in W[f'{a}-{s}']['what'])):
                if not ok: bad+=1; print(a,s,t)
        p='%s/prompts2/%s-%s.txt'%(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),a,s)
        if open(p).read()!=o: bad+=1; print(a,s,'saved prompt is stale')
print(n,'activity prompts,',len(R),'rewritten, problems:',bad)
