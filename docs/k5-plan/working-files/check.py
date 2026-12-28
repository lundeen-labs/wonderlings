import re,json,collections
from map import L
wa=open('/home/user/std/wa-math.md').read(); sci=open('/home/user/std/wa-sci.md').read(); ela=open('/home/user/std/wa-ela.md').read()
mc={}
for g,dom,cat,n in set(re.findall(r'\bM\.([K1-5])\.(DA|Q|R|SR)\.([A-Z]+)\.(\d+)\b',wa)): mc[f'{g}.{cat}.{n}']=f'M.{g}.{dom}.{cat}.{n}'
sc={}
for g,cat,n in set(re.findall(r'\bS\.(K-2|3-5|[K1-5])\.([A-Z]+\d?)\.(\d+)\b',sci)): sc[f'{g}-{cat}-{n}']=f'S.{g}.{cat}.{n}'
# ELA: letters under each standard
gr=['KINDERGARTEN','GRADE 1','GRADE 2','GRADE 3','GRADE 4','GRADE 5']
ec={}; cur=None; let=None
for line in ela.split('\n'):
    m=re.search(r'ELA\.([K1-5])\.([A-Z]+)\.(\d+)',line)
    if m and re.match(r'^(\*\*|#+ )',line): cur=m.group(0); ec[cur]=line; continue
    if re.match(r'^#{2,4} ',line) and not m: cur=None if line.startswith('### ') else cur
    m=re.match(r'^\*\*([a-z])\.\*\*',line)
    if m and cur: ec[cur+m.group(1)]=line
bad=[];used=set()
for r in L:
    r['wa']=[]
    for c in r['codes']:
        v=c if c in ec else mc.get(c) or sc.get(c)
        if not v: bad.append((r['land'],r['grade'],c))
        else: r['wa'].append(v); used.add(c)
        g=r['grade']; cg=c.split('.')[1] if c.startswith('ELA') else re.match(r'K-2(?=-E)|3-5(?=-E)|[K1-5]',c).group(0)
        ok= cg==g or (cg=='K-2' and g in 'K12') or (cg=='3-5' and g in '345')
        if not ok: bad.append(('GRADE',r['land'],g,c))
print('bad',bad)
print('math',len(mc),'uncovered',sorted(set(mc)-used)); print('science',len(sc),'uncovered',sorted(set(sc)-used))
print('ELA codes known',len(ec),'used',len([u for u in used if u.startswith('ELA')]))
lands=[]; [lands.append(r['land']) for r in L if r['land'] not in lands]
print(len(L),collections.Counter(r['status'] for r in L)); 
for g in 'K12345': print(g,collections.Counter(r['status'] for r in L if r['grade']==g), 'empty lands',[l for l in lands if not any(r['land']==l and r['grade']==g for r in L)])
json.dump(L,open('map.json','w'),indent=1)
