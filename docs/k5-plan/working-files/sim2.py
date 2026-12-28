# Made-up children, not real ones. The game's real "learned" rule against children who only half know a skill, then the later checks.
import random,re
rng=random.Random(7); N=4000
src=open('/home/user/src/wonderlings/core/constants.ts').read()
g=lambda k: float(re.search(k+r':\s*([\d.]+)',src)[1]); I,T,S,G=g('pInit'),g('pTransit'),g('pSlip'),g('pGuess'); TH=float(re.search(r'MASTERY_THRESHOLD\s*=\s*([\d.]+)',src)[1])
print('game values start',I,'learn',T,'slip',S,'guess',G,'learned at',TH)
def learned(r,cap,items=12):
    k=I;done=set();hard=int((items-1)*2/3)
    for n in range(1,cap+1):
        d=len(done); target=round(min(1,d/3)*(items-1)); it=min((i for i in range(items) if i not in done),key=lambda i:abs(i-target),default=rng.randrange(items))
        ok=rng.random()<r; b=k; k=k*(1-S)/(k*(1-S)+(1-k)*G) if ok else k*S/(k*S+(1-k)*(1-G)); k+=(1-k)*(T if ok else 0)
        if ok: done.add(it)
        if not(b>=TH or (len(done)>=4 and any(i>=hard for i in done))): k=min(k,TH-.01)
        if k>=TH: return n
def two3(r): return sum(rng.random()<r for _ in range(3))>=2
def one(r): return rng.random()<r or two3(r)          # one question; a miss brings the three-question check
print('true first-try rate | learned within 20 | median questions | still there after 1 week | after all checks')
for r in (.4,.5,.6,.7,.8,.9,.95):
    a=[learned(r,20) for _ in range(N)]; m=[x for x in a if x]
    w=sum(two3(r) for _ in m); z=sum(two3(r) and one(r) and one(r) for _ in m)
    print(f'{r:.2f} {len(m)/N:.0%} {sorted(m)[len(m)//2] if m else None} {w/len(m):.0%} {z/len(m):.0%}')
for per in (15,20,25):   # questions of new work per skill; checks 3+1+1
    print('review share, questions per skill',per,f'{5/(per+5):.0%}')
