"""strip61.py WWW : takes the first mission's files out of the game's folder (1.8.94): Ollie's and the kidnappers' voices and bodies,
and Cal's two lines that talk about it. Prints what went and how big it was."""
import sys,os,json,shutil,pathlib
W=pathlib.Path(sys.argv[1]);n=0
def size(p):return sum(f.stat().st_size for f in p.rglob('*') if f.is_file()) if p.is_dir() else p.stat().st_size
for q in('audio/ep1','data/vo/ep1.json','characters/ollie.glb','characters/goonA.glb','characters/goonB.jpg','audio/cal/CAL_walk_27.opus','audio/cal/CAL_drive_20.opus'):
    p=W/q
    if not p.exists():continue
    k=size(p);n+=k;print('gone',q,k);shutil.rmtree(p) if p.is_dir() else p.unlink()
BAD={'CAL_walk_27','CAL_drive_20'}
def put(p,t):
    q=p.with_name(p.name+'.new');q.write_text(t);os.replace(q,p)      # a new file, never a write through a shared one
p=W/'data/vo/cal.json';t=p.read_text();j=json.loads(t);L=[l for l in j['lines'] if l['id'] not in BAD]
if len(L)!=len(j['lines']):
    head=t[:t.index('"lines":[')];put(p,head+'"lines":[\n'+',\n'.join(json.dumps(l,ensure_ascii=False) for l in L)+'\n]}\n');assert json.loads(p.read_text())['lines']==L;print('lines',len(j['lines']),'->',len(L))
for f in('index.json','lipsync.json'):
    p=W/'audio/cal'/f;j=json.loads(p.read_text());k=[x for x in j if x not in BAD] if isinstance(j,list) else {a:b for a,b in j.items() if a not in BAD}
    if len(k)!=len(j):put(p,json.dumps(k,ensure_ascii=False,separators=(',',':') if isinstance(j,list) else (', ',': ')));print(f,len(j),'->',len(k))
print('freed',n)
