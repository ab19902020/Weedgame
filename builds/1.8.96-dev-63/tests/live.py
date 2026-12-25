import json,sys,collections
p=json.load(open(sys.argv[1]));tot=collections.Counter();st=collections.Counter()
def w(n,path):
    f=n['callFrame'];k=f['functionName']+':'+str(f['lineNumber']+1)
    path=path+[k];s=n.get('selfSize',0)
    if s: tot[k]+=s; st[' < '.join(reversed(path[-7:]))]+=s
    for c in n.get('children',[]):w(c,path)
w(p['head'],[]);T=sum(tot.values());print('live total %.0f MB'%(T/1048576))
for k,v in st.most_common(int(sys.argv[2]) if len(sys.argv)>2 else 25):print('%.1f MB  %s'%(v/1048576,k[:330]))
