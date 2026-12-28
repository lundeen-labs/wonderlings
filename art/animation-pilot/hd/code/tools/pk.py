import sys,json,os; sys.path.insert(0,'/mnt/project-files/animation-pilot/hd/code')
import ledger; from moves import order,anchor,ref0
out=sys.argv[1]; K=sys.argv[2:]; cur=dict(lib='',orders={},done=[],refs={})
for k in K:
    a,s=k.split('-',1); assert ledger.status()[k] in ledger.OPEN,(k,ledger.status()[k]); cur['orders'][k]=order(a,s); cur['refs'][a]=anchor(a) or ref0(a)
json.dump(cur,open(out,'w')); print(os.path.getsize(out),list(cur['orders']))
