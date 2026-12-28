"""q.py: builds what stands in q.txt ("animal sheet" a line), four at once, never two of one animal; stops after 40 idle minutes"""
import subprocess,time,os
Q='/home/user/q.txt'; L='/home/user/q.log'; done=0; run={}; idle=time.time(); open(Q,'a').close()
while time.time()-idle<2400:
    for a in list(run):
        p,s=run[a]
        if p.poll() is not None: open(L,'a').write(f'{time.strftime("%H:%M")} {a} {s} {"ok" if p.returncode==0 else "FAILED"}\n'); run.pop(a)
    T=[l.split() for l in open(Q) if l.strip()]
    if not hasattr(time,'_d'): time._d=set()
    for i,(a,s) in enumerate(T):
        if i in time._d or a in run or len(run)>=4: continue
        if any(j not in time._d and T[j][0]==a for j in range(i)): continue
        time._d.add(i); run[a]=(subprocess.Popen(['/home/user/inb/v/bin/python','flow.py',a,s],cwd='/mnt/project-files/animation-pilot/hd/code',env=dict(os.environ,OMP_NUM_THREADS='1'),stdout=open(f'/home/user/ql-{a}-{s}.txt','w'),stderr=subprocess.STDOUT),s)
    if run: idle=time.time()
    time.sleep(1.5)
