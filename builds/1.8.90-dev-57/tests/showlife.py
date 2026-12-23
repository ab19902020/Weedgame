import sys,json
t=open(sys.argv[1]).read()
try: d=json.loads(t)
except Exception: print(t[:1500]); sys.exit()
if isinstance(d,str): d=json.loads(d)
for r in d:
  print('==',r['kind'],'none' if r.get('none') else (r['over'],r['done'],r['after'],[e for e in r['errs'] if 'TextureSource' not in e]))
  for l in r.get('log',[])[:int(sys.argv[2]) if len(sys.argv)>2 else 9]: print('   ',l)
