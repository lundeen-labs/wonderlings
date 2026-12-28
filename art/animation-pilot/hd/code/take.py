"""take.py name=bytes ...: puts Drive downloads into raw/, matched by exact file size (downloads finish in any order)"""
import sys,glob,os,shutil; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import ledger
B={os.path.getsize(f):f for f in sorted(glob.glob('/tmp/claude-tool-results/*/mcp-Google_Drive-blob*.webp'),key=os.path.getmtime)}
for a in sys.argv[1:]:
    n,s=a.split('='); f=B.get(int(s)); 
    if f: shutil.copy(f,f'/mnt/project-files/animation-pilot/hd/raw/{n}.webp')
    print(n,'ok' if f else 'NOT FOUND', 'in the ledger' if f and ledger.mark(n,'painted') else '')
