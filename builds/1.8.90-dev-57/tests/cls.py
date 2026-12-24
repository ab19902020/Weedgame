# cls.py NAME [method|-] [max] : print a class of the live app.js, or one of its methods, or list the methods
import sys,re
a=open('/tmp/claude-0/s/402911906921/scratchpad/game57/assets/www/'+(sys.argv[4] if len(sys.argv)>4 else 'app.js')).read()
def body(k):
    d=0;j=k;q=None
    while j<len(a):
        c=a[j]
        if q:
            if c=='\\':j+=1
            elif c==q:q=None
        elif c in '"\'`':q=c
        elif c=='{':d+=1
        elif c=='}':
            d-=1
            if d==0:return a[k:j+1]
        j+=1
n=sys.argv[1];m=sys.argv[2] if len(sys.argv)>2 else '-';mx=int(sys.argv[3]) if len(sys.argv)>3 else 3000
i=-1
for p in (f'class {n}{{',f'class {n} ',f' {n}=class',f',{n}=class',f'function {n}('):
    i=a.find(p)
    if i>=0:break
if i<0:print('none');sys.exit()
if p.startswith('function'):
    k=a.index('{',i);t=a[i:k]+body(k);print(i,len(t));print(t[:mx]);sys.exit()
k=a.index('{',i);t=body(k)
if m=='-':
    print(i,len(t),re.findall(r'[};{]\s*(?:static )?(?:async )?((?:get |set )?[a-zA-Z_$][\w$]*)\([^()]*(?:\([^()]*\))?[^()]*\)\{',t));sys.exit()
for x in re.finditer(r'[};{]\s*((?:async )?'+re.escape(m)+r'\([^{]*\)\{)',t):
    s=k+x.start(1);e=k+x.end(1)-1;b=body(e);print(s,len(b));print((a[s:e]+b)[:mx]);print('--')
