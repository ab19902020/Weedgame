# new global names of the Last Bus files that the game already uses
import re,glob
S='/tmp/claude-0/s/402911906921/scratchpad/';app=open(S+'bus/app.clean.js').read();bad=[]
for f in ['bus58data.js','city58.js','depot58.js','bus58.js','lastbus58.js']:
    try:s=open(S+'dev56/src/'+f).read()
    except FileNotFoundError:continue
    for l in s.split('\n'):
        for n in re.findall(r'^(?:const|let|var|class|function)\s+([\w$]+)',l):
            c=len(re.findall(r'(?<![\w$.])'+re.escape(n)+r'(?![\w$])',app))
            if c:bad.append((f,n,c))
print('CLASH' if bad else 'NAMES-OK',bad)
