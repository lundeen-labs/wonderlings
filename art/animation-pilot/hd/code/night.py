"""night.py: picks the next sheets to paint from the ledger and packs them for the page runner, one set of files per browser tab.
python3 night.py [how many=100] [tabs=3] [out folder=/home/user/up]   -> n1-1.json, n2-1.json, ... (tab, part) and night.txt
Order: resting sheets, then taps, then every other movement, Jungle first, land by land. The activity sheets (act...) wait until their rewrite is settled: NIGHT_ACTS=1 lets them in.
An animal's other sheets need its finished resting sheet as the reference, so an animal without one gets only its resting sheet. Run it again after those are saved."""
import os,sys,json
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
import ledger; from moves import order,anchor,ref0,HD
MAX=3_600_000   # the page's file box takes about 3.8 MB
def pick(n):
    D=ledger.load(); R={}; land={}
    for r in D['rows']: R.setdefault((r['animal'],r['sheet']),r['status']); land[r['animal']]=r['land']
    lands=list(dict.fromkeys(land.values())); lands.sort(key=lambda l:l!='Jungle'); an=sorted(land,key=lambda a:lands.index(land[a])); sh=list(dict.fromkeys(s for _,s in R)); has=lambda a:os.path.exists(f'{HD}/raw/{a}-rest.webp') and R[(a,'rest')] not in ledger.OPEN
    op=lambda a,s:R.get((a,s)) in ledger.OPEN
    q=[(a,'rest') for a in an if op(a,'rest')]+[(a,'tap') for a in an if has(a) and op(a,'tap')]
    q+=[(a,s) for l in lands for a in an if land[a]==l and has(a) for s in sh if s not in('rest','tap') and (not s.startswith('act') or os.environ.get('NIGHT_ACTS')) and op(a,s)]
    return q[:n]
def pack(keys,tabs,out):
    T=[[] for _ in range(tabs)]; load=[0]*tabs; home={}
    # rests and taps are dealt out in turn; an animal's movements go six to a tab, so its reference is sent few times
    for a,s in keys:
        t,c=home.get(a,(0,9)) if s not in('rest','tap') else (0,9)
        if c>=6: t,c=min(range(tabs),key=lambda i:load[i]),0
        if s not in('rest','tap'): home[a]=(t,c+1)
        T[t].append((a,s)); load[t]+=1
    lib=open(HERE+'/runner.js').read(); refs={}; done=[k for k,v in ledger.status().items() if v not in ledger.OPEN]; rep=[]
    for f in os.listdir(out):
        if f[:1]=='n' and f[1:2].isdigit() and f.endswith('.json'): os.remove(f'{out}/{f}')
    for i,L in enumerate(T):
        part=1; cur=dict(lib=lib,orders={},done=done,refs={}); size=len(json.dumps(cur))
        def flush():
            p=f'{out}/n{i+1}-{part}.json'; json.dump(cur,open(p,'w')); rep.append((os.path.basename(p),os.path.getsize(p),list(cur['orders'])))
        for a,s in L:
            if a not in refs: refs[a]=(None if s=='rest' else anchor(a)) or ref0(a)
            o=order(a,s); add=len(json.dumps(o))+(0 if a in cur['refs'] else len(refs[a]))
            if size+add>MAX: flush(); part+=1; cur=dict(lib=lib,orders={},done=done,refs={}); size=len(json.dumps(cur))
            cur['orders'][f'{a}-{s}']=o; cur['refs'][a]=refs[a]; size+=add
        if cur['orders']: flush()
    open(out+'/night.txt','w').write('\n'.join(f'{n} {b} {len(k)}: '+' '.join(k) for n,b,k in rep)+'\n'); return rep
if __name__=='__main__':
    n=int(sys.argv[1]) if len(sys.argv)>1 else 100; tabs=int(sys.argv[2]) if len(sys.argv)>2 else 3; out=sys.argv[3] if len(sys.argv)>3 else '/home/user/up'; os.makedirs(out,exist_ok=True)
    k=pick(n); [print(a,b,len(c),*c) for a,b,c in pack(k,tabs,out)]; print(len(k),'sheets')
