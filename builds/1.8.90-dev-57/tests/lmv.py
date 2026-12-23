# lmv.py CITY ID[@bearing[@distance[@camheight[@fov]]]] ... : camera lines for surv.sh, aimed at a landmark (bearing: where the camera stands, 0 north, 90 east)
import json,sys,math
c=sys.argv[1];p=json.load(open(f'../game57/assets/www/world/city/{c}/places.json'))
L={}
for l in p['landmarks']: L.setdefault(l['oid'],l);L.setdefault(l['id'],l)
o=[]
for a in sys.argv[2:]:
    q=a.split('@');l=L.get(q[0])
    if not l: print('no',q[0],file=sys.stderr);continue
    r=l['ring'];xs=[t[0] for t in r];zs=[t[1] for t in r];x=(min(xs)+max(xs))/2;z=(min(zs)+max(zs))/2
    H=max([v['y1'] for v in l.get('parts',[])]+[l.get('wall') or 0,12]) if l.get('parts') else (l.get('wall') or 25)
    s=max(max(xs)-min(xs),max(zs)-min(zs),H*1.1);b=math.radians(float(q[1]) if len(q)>1 and q[1] else 180);d=float(q[2]) if len(q)>2 and q[2] else s*1.15+20;y=l['base']
    h=float(q[3]) if len(q)>3 and q[3] else 14;f=q[4] if len(q)>4 else '55'
    o.append(f"{q[0]}|{x+math.sin(b)*d:.1f}|{h:.1f}|{z-math.cos(b)*d:.1f}|{x:.1f}|{H*.42:.1f}|{z:.1f}|{f}")
print('\n'.join(o))
