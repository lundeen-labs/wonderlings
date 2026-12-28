# Simulated children, not real ones: does the level rule settle in the right place, and how fast?
import random,math,statistics as st
STEPS=[i*0.5 for i in range(12)]          # 0=K first half ... 5.5=grade 5 second half
def p(theta,d,guess=0.15): return guess+(1-guess)/(1+math.exp(-2.2*(theta-d)))   # P(first try right); theta-d=0.6 -> ~.82
def child(rule,theta,start,rng,n=120):
    lvl=max(0,start-0.5) if rule=="new" else start; hist=[]; q=0; good=set(); missrun=0
    if rule=='new':                          # warm-up: at most 6 questions, one grade at a time then half
        jump=1.0; last=None
        for _ in range(6):
            ok=rng.random()<p(theta,lvl); hist.append((lvl,ok)); 
            if last is not None and ok!=last: jump=0.5
            last=ok; lvl=min(5.5,max(0,lvl+(jump if ok else -jump)))
        lvl=max(0,lvl-0.5)                   # begin half a step easier than the warm-up's end
    right=0;tot=0
    while len(hist)<n:
        ok=rng.random()<p(theta,lvl); hist.append((lvl,ok)); tot+=1
        if ok: right+=1; missrun=0
        else: missrun+=1
        theta+=0.004 if ok else 0.002        # slow learning
        if rule=='today':                     # climbs only by mastering each skill: 3 skills a half grade, 4 right each
            if right>=12: lvl=min(5.5,lvl+0.5); right=0;tot=0
        else:
            if missrun>=2 or (tot>=6 and right/tot<0.6): lvl=max(0,lvl-0.5); right=tot=missrun=0
            elif right>=8 and right/tot>=0.85: lvl=min(5.5,lvl+0.5); right=tot=missrun=0
    return hist,theta
def run(rule,offset=0,seed=1,N=4000):
    rng=random.Random(seed); settle=[];succ=[];gap=[];early=[]
    for _ in range(N):
        t=rng.uniform(0.6,5.6); s=0 if rule=='today' else min(5.5,max(0,round((t-0.4+offset)*2)/2))
        h,_=child(rule,t,s,rng); want=t-0.6
        k=next((i for i in range(len(h)-10) if abs(st.mean(x[0] for x in h[i:i+10])-want)<=0.5),len(h)); settle.append(k)
        succ.append(st.mean(x[1] for x in h[6:])); early.append(st.mean(x[1] for x in h[:20])); gap.append(abs(st.mean(x[0] for x in h[-20:])-want))
    q=sorted(settle); print(f"{rule:6} start off by {offset:+}: questions to right level median {q[N//2]} p90 {q[int(N*.9)]}; first-try right {st.mean(succ):.0%} (first 20: {st.mean(early):.0%}); children under 70% right {sum(x<.7 for x in succ)/N:.0%}; end gap {st.mean(gap):.2f} grades")
run('today')
for o in (0,-1,1,-2,2): run('new',o)
