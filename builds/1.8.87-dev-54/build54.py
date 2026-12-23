#!/usr/bin/env python3
"""Run the County 1.8.87 dev-54: applies this release's changes to the shipped dev-53 app.js and worker.js.
usage: build54.py BASE_WWW OUT_WWW    (BASE_WWW: the extracted dev-53 assets/www, never modified)"""
import sys,shutil,pathlib,re
here=pathlib.Path(__file__).parent;base=pathlib.Path(sys.argv[1]);out=pathlib.Path(sys.argv[2])
F={n:(base/n).read_text() for n in('app.js','worker.js','hud.css','index.html')}
def src(n):return(here/'src'/n).read_text()
def rep(f,old,new,count=1):
    n=F[f].count(old)
    if n!=count:raise SystemExit(f'{f}: expected {count} of {old[:90]!r}, found {n}')
    F[f]=F[f].replace(old,new)
def before(f,anchor,code):rep(f,anchor,code+anchor)
for p in sorted((here/'patches').glob('*.py')):exec(compile(p.read_text(),str(p),'exec'))
for n,t in F.items():
    if not (out/n).exists() or (out/n).read_text()!=t:(out/n).write_text(t)
print('built',{n:len(t) for n,t in F.items()})
