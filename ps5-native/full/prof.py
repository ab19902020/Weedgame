# Reads prof.txt: time by function, self and inclusive
import sys,re,collections
S=collections.Counter();I=collections.Counter();T=0
for r in open(sys.argv[1]).read().split('\x01'):
    if not r.strip():continue
    n,st=r.split('\n',1);n=int(n);T+=n
    fr=[l.strip()[3:] for l in st.split('\n') if l.strip() and '(p:' not in l and 'p:1' not in l]
    if not fr:continue
    S[fr[0]]+=n
    for f in {re.sub(r':\d+:\d+\)',')',x) if 0 else x.split(' ')[0]+' '+re.sub(r'^.*?\(','',x) for x in fr}:I[f]+=n
print('total',T*4,'ms');print('SELF');[print(v*4,k) for k,v in S.most_common(int(sys.argv[2]))];print('INCLUSIVE');[print(v*4,k) for k,v in I.most_common(int(sys.argv[2])*2)]
