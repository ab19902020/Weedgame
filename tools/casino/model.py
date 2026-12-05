"""Blender 5.1+ authoring source. Coordinates below are game metres, Y up."""
import bpy, json, math, os, shutil
from pathlib import Path
from math import cos,sin,pi
from collections import defaultdict
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'www/assets/casino'
OUT.mkdir(parents=True,exist_ok=True)
if bpy.app.version < (5,1,0) and not os.getenv('KILN_PREVIEW'): raise RuntimeError('Use Blender 5.1 or newer')
bpy.ops.wm.read_factory_settings(use_empty=True)
mats={}; batches={}; texts=[]; stations=[]; solids=[]
def material(name,color,metal=0,glow=0,texture=None):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*color,1)
    bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=.36 if metal else .62
    bs.inputs['Emission Color'].default_value=(*color,1);bs.inputs['Emission Strength'].default_value=glow
    if texture:
        n=m.node_tree.nodes.new('ShaderNodeTexImage');n.image=bpy.data.images.load(str(Path(__file__).parent/'textures'/(texture+'.png')))
        m.node_tree.links.new(n.outputs['Color'],bs.inputs['Base Color'])
        if glow:m.node_tree.links.new(n.outputs['Color'],bs.inputs['Emission Color'])
    m.use_backface_culling=False;mats[name]=m
for n,c,m,e in [('onyx',(.037,.044,.049),.48,0),('brass',(.67,.39,.13),.75,0),('ivory',(.81,.72,.54),.05,0),('wine',(.29,.043,.075),.12,0),('walnut',(.24,.095,.042),.1,0),('stone',(.25,.26,.25),.05,0),('glass',(.055,.145,.16),.62,0),('goldlight',(1,.66,.28),.15,1.65),('teal',(.1,.74,.67),.1,1),('red',(.64,.05,.08),.12,0),('blue',(.12,.36,.65),.1,0),('roof',(.075,.085,.10),.35,0)]:material(n,c,m,e)
titles=['prism','corsair','lunar','orchard','draw']
for n in titles+['roulette','blackjack','poker','baccarat','carpet']:material(n,(1,1,1),0,.42 if n in titles else 0,n)
def face(mat,pts,uv=None):
    v,f,uvs=batches.setdefault(mat,([],[],[]));offset=len(v)
    v.extend((x,-z,y) for x,y,z in pts);f.append(tuple(range(offset,offset+len(pts))))
    uvs.extend(uv or [(0,0)]*len(pts))
def box(m,x,y,z,w,h,d):
    a,b,c=w/2,h/2,d/2
    p=[(x+i*a,y+j*b,z+k*c) for i,j,k in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]]
    for ids in [(0,3,2,1),(4,5,6,7),(0,4,7,3),(5,1,2,6),(3,7,6,2),(0,1,5,4)]:face(m,[p[i] for i in ids])
def disk(m,x,y,z,rx,rz,h,n=32,inner=0):
    for i in range(n):
        a=i*2*pi/n;b=(i+1)*2*pi/n
        def P(t,r,H):return (x+rx*cos(t)*r,y+H,z+rz*sin(t)*r)
        face(m,[P(a,1,-h/2),P(a,1,h/2),P(b,1,h/2),P(b,1,-h/2)])
        for H in [-h/2,h/2]:
            pts=[P(a,1,H),P(b,1,H),P(b,inner,H),P(a,inner,H)] if inner else [P(a,1,H),P(b,1,H),(x,y+H,z)]
            face(m,pts if H<0 else list(reversed(pts)))
        if inner:face(m,[P(a,inner,-h/2),P(b,inner,-h/2),P(b,inner,h/2),P(a,inner,h/2)])
def screen(m,x,y,z,w,h):
    face(m,[(x-w/2,y-h/2,z),(x+w/2,y-h/2,z),(x+w/2,y+h/2,z),(x-w/2,y+h/2,z)],[(0,0),(1,0),(1,1),(0,1)])
def cloth(m,x,y,z,w,d,repeat=(1,1)):
    u,v=repeat;face(m,[(x-w/2,y,z+d/2),(x+w/2,y,z+d/2),(x+w/2,y,z-d/2),(x-w/2,y,z-d/2)],[(0,0),(u,0),(u,v),(0,v)])
def lettering(body,x,y,z,size,mat='goldlight'):
    c=bpy.data.curves.new(body,'FONT');c.body=body;c.align_x='CENTER';c.align_y='CENTER';c.size=size;c.extrude=.008;c.resolution_u=3;c.materials.append(mats[mat])
    o=bpy.data.objects.new(body,c);bpy.context.collection.objects.link(o);o.location=(x,-z,y);o.rotation_euler=(pi/2,0,0);texts.append(o)
def finish(name):
    for m,(v,f,uv) in batches.items():
        mesh=bpy.data.meshes.new(m);mesh.from_pydata(v,[],f);mesh.materials.append(mats[m]);mesh.update()
        if m in titles+['roulette','blackjack','poker','baccarat','carpet']:
            layer=mesh.uv_layers.new()
            for i,xy in enumerate(uv):layer.data[i].uv=xy
        obj=bpy.data.objects.new(m,mesh);bpy.context.collection.objects.link(obj)
    source=ROOT/'art/casino'
    source.mkdir(parents=True,exist_ok=True)
    bpy.ops.file.pack_all()
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(source/(name+'.blend')),compress=True,copy=True)
    bpy.ops.object.select_all(action='SELECT')
    bpy.context.view_layer.objects.active=next(iter(bpy.context.scene.objects))
    bpy.ops.object.convert(target='MESH')
    bpy.ops.export_scene.gltf(filepath=str(OUT/(name+'.glb')),export_format='GLB',export_yup=True,export_animations=False)
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete();batches.clear();texts.clear()
# Road frontage: stepped crown, glazed entrance and illuminated canopy.
box('stone',0,-.65,0,62.7,1.35,42.1);box('roof',0,3.75,0,62.7,7.5,42.1)
for x in range(-30,31,2):
    box('walnut' if abs(x)<8 else 'onyx',x,3.4,21.1,1.91,6.6,.15)
    box('brass',x-.94,3.55,21.23,.055,6.8,.12)
for i in range(-4,5):
    box('glass',i*1.18,1.8,21.3,1.12,3.5,.1)
    box('brass',i*1.18+.58,1.8,21.38,.045,3.56,.09)
for h in [3.75,4.04,7.28]:box('goldlight',0,h,21.23,62.5,.055,.12)
box('onyx',0,4.16,22.55,16.3,.36,3.3);box('brass',0,4.13,24.21,16.36,.18,.08)
for x in [-7.8,7.8]:box('brass',x,2,23.75,.18,4,.18)
box('wine',0,5.84,21.25,23,2.48,.27)
lettering('K I L N   &   C R O W N',0,6.18,21.44,1.13);lettering('R E A D I N G    •    C A S I N O',0,5.17,21.44,.43,'ivory')
for x in [-22,22]:
    box('brass',x,3.14,21.26,4.3,4.2,.13);screen('corsair' if x<0 else 'prism',x,3.14,21.35,4.06,3.96)
for x in [-13.8,13.8]:
    for j,h in enumerate([.5,.9,1.25,.9,.5]):
        box('brass',x+(j-2)*.29,5.35+h/2,21.36,.21,h,.09)
    box('goldlight',x,5.22,21.39,1.58,.065,.09)
for x in [-5.8,-3.8,3.8,5.8]:
    disk('onyx',x,.36,23.25,.13,.13,.72,16);disk('goldlight',x,.72,23.25,.12,.12,.06,16)
for x in range(-27,29,7):
    box('onyx',x,7.88,-12,3.4,.9,2.3)
    for k in range(7):box('stone',x,8.34,-12+k*.24-.72,3.2,.04,.08)
finish('frontage')
# Main gaming hall. Front door at (0,+20); accessible centre aisle.
cloth('carpet',0,0,0,62,42,(37,25));box('roof',0,6.25,0,62,.22,42)
for z in [-21,21]:box('walnut',0,3,z,62,6,.22)
for x in [-31,31]:box('walnut',x,3,0,.22,6,42)
for z in [-20.81,20.81]:
    for x in range(-30,31,3):
        box('onyx',x,3,z,2.86,5.3,.12);box('brass',x,2.3,z-.1 if z>0 else z+.1,2.68,.043,.09)
for x in [-30.8,30.8]:
    for z in range(-20,21,2):box('brass',x,3,z,.12,5.45,.06)
for x in [-23,-9,9,23]:
    for z in [-10,4,14]:
        disk('brass',x,5.76,z,3.55,2.9,.31,48,.88);disk('goldlight',x,5.55,z,3.42,2.8,.08,48,.96)
for z in [-16,-4,9,18]:box('goldlight',0,6.08,z,59,.08,.08)
def obstacle(x,z,w,d): solids.append([x,z,w/2,d/2])
def chair(x,z,back=1):
    disk('onyx',x,.08,z,.38,.38,.12,12);disk('brass',x,.4,z,.075,.075,.6,10)
    disk('brass',x,.47,z,.25,.25,.035,12,.84);disk('wine',x,.77,z,.37,.37,.14,16)
    # Curved upholstered back, stitched horizontal channels and brass piping.
    for j in range(12):
        a,b=(j/12-.5)*1.96,( (j+1)/12-.5)*1.96
        def arc(t,r,h):return (x+r*sin(t),h,z+back*r*cos(t))
        for lo,hi,m in [(.78,.81,'brass'),(.81,.98,'wine'),(.98,.994,'walnut'),(.994,1.16,'wine'),(1.16,1.19,'brass')]:
            for radius in [.34,.42]:face(m,[arc(a,radius,lo),arc(a,radius,hi),arc(b,radius,hi),arc(b,radius,lo)])
            face(m,[arc(a,.34,hi),arc(a,.42,hi),arc(b,.42,hi),arc(b,.34,hi)])
        for t in ([a] if j==0 else [b] if j==11 else []):
            face('brass',[arc(t,.34,.79),arc(t,.42,.79),arc(t,.42,1.19),arc(t,.34,1.19)])
def station(kind,x,z):stations.append(dict(kind=kind,x=x,z=z))
def cabinet(x,z,kind):
    box('onyx',x,.55,z,1.14,1.1,.86);box('brass',x,.13,z,1.18,.09,.9)
    box('roof',x,1.53,z-.12,1.12,1.18,.56);box('brass',x,1.61,z+.17,1.05,.96,.05)
    screen(kind,x,1.61,z+.21,.96,.86);box('onyx',x,1.02,z+.38,1.16,.12,.5)
    for j in range(4):disk('teal' if j==3 else 'goldlight',x-.31+j*.2,1.092,z+.42,.048,.048,.015,12)
    box('onyx',x,2.28,z-.13,1.15,.27,.57);box('goldlight',x,2.43,z-.13,1.12,.04,.55)
    for dx in [-.56,.56]:box('teal',x+dx,1.63,z+.18,.029,1.22,.035)
    chair(x,z+1);station(kind,x,z+1.85)
for flank in [-1,1]:
    for row,z in enumerate([-10,-4,2,8]):
        for bank in range(2):
            xs=[flank*(14+bank*8+i*1.32) for i in range(5)]
            for i,x in enumerate(xs):cabinet(x,z,titles[(row+bank+i)%5])
            obstacle(sum(xs)/5,z+.38,6.5,2.04)
def table(x,z,k):
    w=4.5 if k=='roulette' else 3.7
    box('onyx',x,.45,z,w*.62,.86,1.05);box('brass',x,.17,z,w*.7,.09,1.2)
    box('walnut',x,.97,z,w,.24,1.95)
    cloth(k,x+.55 if k=='roulette' else x,1.101,z,w-1.28 if k=='roulette' else w-.15,1.77)
    for end in [-1,1]:box('brass',x,1.01,z+end*.968,w,.06,.06)
    if k=='roulette':
        wx=x-w*.31;disk('walnut',wx,1.18,z,.52,.52,.13,48);disk('brass',wx,1.27,z,.45,.45,.07,48,.87)
        for i in range(37):
            a=i*2*pi/37;disk('teal' if i==0 else 'red' if i%2 else 'onyx',wx+.365*cos(a),1.28,z+.365*sin(a),.032,.032,.028,6)
        disk('brass',wx,1.34,z,.073,.073,.18,12);disk('ivory',wx+.38,1.32,z,.025,.025,.042,10)
    else:
        for j in range(4):
            box('ivory',x-.59+j*.18,1.113,z-.35,.13,.018,.19)
            box('red',x-.59+j*.18,1.125,z-.35,.032,.006,.042)
    for j in range(7):
        for h in range(2+j%4):disk(['red','ivory','blue'][j%3],x+.41+j*.077,1.12+h*.016,z-.68,.044,.044,.015,12)
    for offset in [-1,0,1]:chair(x+offset,z+1.47)
    obstacle(x,z+.35,w,2.85);station(k,x,z+2.45)
for i,z in enumerate([-10,-3,4,11]):
    for j,x in enumerate([-8,0,8]):table(x,z,['roulette','blackjack','baccarat','poker'][(i+j)%4])
# Show bar, spirits shelves, ribbed counter, lounge banquettes and cashier.
box('wine',0,2,-20.55,24,4,.2);lettering('T H E   C O P P E R   R O O M',0,4.35,-20.4,.82)
box('onyx',0,.2,-17.6,14,.4,4);obstacle(0,-17.6,14,4)
for i in range(-6,7):box('brass',i*1.52,2.05,-20.3,.055,3.65,.08)
for x in [-22,22]:
    box('walnut',x,.65,-16.65,10,1.3,1.1);box('brass',x,1.33,-16.65,10.24,.09,1.22);obstacle(x,-16.65,10.3,1.35)
    for j in range(32):box('brass',x-4.7+j*.30,.64,-16.05,.045,1.13,.05)
    for h in [1.4,2.25]:
        box('brass',x,h,-20,8.8,.075,.52)
        for j in range(19):
            bx=x-4+j*.44;disk(['glass','wine','brass'][j%3],bx,h+.21,-20,.085,.085,.34,10);disk('glass',bx,h+.42,-20,.04,.04,.13,8)
    for j in range(5):
        chair(x-3.6+j*1.8,-15.5);obstacle(x-3.6+j*1.8,-15.5,.8,.8)
for x in [-22,22]:
    box('wine',x,.5,16.9,7.8,.75,1.35);box('wine',x,1.0,17.52,7.9,1.15,.24);obstacle(x,17,8,1.65)
    for i in [-2.6,0,2.6]:disk('brass',x+i,.55,15.4,.53,.53,.09);disk('onyx',x+i,.27,15.4,.12,.12,.52);obstacle(x+i,15.4,1.1,1.1)
for x in [-9,9]:
    box('onyx',x,.65,17.4,4.0,1.3,1.0);box('brass',x,1.34,17.4,4.15,.08,1.15);obstacle(x,17.4,4.2,1.2)
for x in range(-2,3):box('glass',x*1.05,1.5,20.68,.98,3,.15)
for x,name in [(-22,'J U N I P E R   B A R'),(22,'T H E   R E S E R V E')]:
    lettering(name,x,3.85,-20.2,.57)
for x,name in [(-9,'C A S H I E R'),(9,'R E C E P T I O N')]:
    for j in range(11):box('brass',x-1.8+j*.36,2.1,17.88,.035,1.45,.045)
    box('onyx',x,3,17.82,4.5,.56,.25);lettering(name,x,3,18,.31)
for x in [-6.5,6.5]:
    box('onyx',x,3,-15.35,.16,5.9,.16)
    for j in range(3):box('onyx',x,3.8+j*.45,-15.22,.65,.42,.52)
box('onyx',0,4.35,-15.17,13,.94,.4);lettering('K I L N   &   C R O W N',0,4.35,-14.94,.65)
for x in [-5,-3,0,3,5]:
    disk('onyx',x,5.6,-16.6,.24,.24,.35);disk('goldlight',x,5.4,-16.6,.18,.18,.03)
disk('onyx',-2,.99,-17.5,1.58,.95,.25)
for px,pz in [(-3,-17.7),(-1,-17.75),(-2,-16.85)]:box('onyx',px,.72,pz,.12,.65,.12)
box('onyx',-2,1.05,-16.65,2.5,.16,.46)
for i in range(35):
    box('ivory',-3.16+i*.068,1.16,-16.55,.062,.055,.28)
    if i%7 not in (2,6):box('onyx',-3.13+i*.068,1.2,-16.62,.035,.07,.15)
for x in [2,2.68,3.36]:
    disk('brass',x,.46,-17.5,.22,.22,.09);box('onyx',x,1.08,-17.5,.045,1.2,.045);box('onyx',x,1.69,-17.5,.2,.075,.075)
finish('hall')
for theme in titles: shutil.copyfile(Path(__file__).parent/'textures'/(theme+'.png'),OUT/(theme+'.png'))
(OUT/'floor.json').write_text(json.dumps(dict(stations=stations,obstacles=solids),separators=(',',':'))+'\n')

