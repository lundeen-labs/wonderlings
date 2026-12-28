"""addbad.py animal:move:k,k ... : turn down pictures by the number they have in the finished sheet (fixes.json counts them before any were taken out)"""
import json,os,sys
P=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/fixes.json'; J=json.load(open(P))
for x in sys.argv[1:]:
    a,m,ks=x.split(':'); F=J.setdefault(f'{a}/{m}',[]); old={n for f in F if f[0]=='bad' for n in f[1:]}; good=[n for n in range(1,400) if n not in old]
    new=[good[int(k)-1] for k in ks.split(',')]; b=next((f for f in F if f[0]=='bad'),None)
    if b: b.extend(new)
    else: F.append(['bad']+new)
    print(x,'->',new)
json.dump(J,open(P,'w'))
