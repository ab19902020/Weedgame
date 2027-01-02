# Reads cprof.txt: native time by function. cprof.py <cprof.txt> <county> <n> [function for its hottest lines]
import sys,bisect,subprocess,collections
syms=[]
for l in subprocess.run(['nm','-C','--defined-only',sys.argv[2]],capture_output=True,text=True).stdout.splitlines():
    a,t,n=l.split(' ',2)
    if t in 'tTwW':syms.append((int(a,16),n))
syms.sort();keys=[a for a,_ in syms]
base=int([l for l in subprocess.run(['nm',sys.argv[2]],capture_output=True,text=True).stdout.splitlines() if l.endswith(' __executable_start')][0].split()[0],16)
C=collections.Counter();L=collections.Counter();T=0
for l in open(sys.argv[1]):
    a=int(l,16)+base;T+=1;i=bisect.bisect_right(keys,a)-1
    n=syms[i][1] if i>=0 and a<keys[-1]+65536 else 'outside'
    C[n]+=1
    if len(sys.argv)>4 and n==sys.argv[4]:L[a]+=1
print(T,'samples')
for n,c in C.most_common(int(sys.argv[3])):print(f'{100*c/T:5.1f}% {n[:110]}')
if L:
    out=subprocess.run(['addr2line','-e',sys.argv[2]]+[hex(a) for a in L],capture_output=True,text=True).stdout.splitlines();M=collections.Counter()
    for a,o in zip(L,out):M[o.split(' ')[0].split('/')[-1]]+=L[a]
    for o,c in M.most_common(60):print(f'{100*c/T:5.2f}% {o}')
