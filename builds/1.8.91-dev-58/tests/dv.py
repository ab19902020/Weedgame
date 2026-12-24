# dv.py "tile x z" ... : camera lines looking square at an opening
import subprocess,sys
o=[]
for i,a in enumerate(sys.argv[2:]):
    k,x,z=a.split();x=float(x);z=float(z)
    t=subprocess.run(['node','near22.cjs',k,str(x),str(z)],capture_output=True,text=True).stdout
    L=[l.split() for l in t.splitlines() if ' part 2' in l];L=[l for l in L if abs(float(l[8]))+abs(float(l[9]))>.5]
    if not L: continue
    n=(float(L[0][8]),float(L[0][9]));o.append(f"{sys.argv[1]}{i}|{x+n[0]*9+n[1]*3:.1f}|2.2|{z+n[1]*9-n[0]*3:.1f}|{x:.1f}|1.6|{z:.1f}|55")
print('\n'.join(o))
