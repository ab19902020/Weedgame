# look.py OUT.jpg key 'cx,cy,cz tx,ty,tz lens [flaps] [gearup]' … : Blender pictures of an airliner (zed/venv/bin/python)
import bpy,sys,json,math,os,numpy as np
S=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));D=S+'/game57/assets/www/props/air/';out,key=sys.argv[1:3];J=json.load(open(S+'/dev56/src/fleet58.json'))[key];B=open(D+key+'.bin','rb').read()
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=20;sc.cycles.use_denoising=True;sc.view_settings.view_transform='AgX';W,H=900,460;sc.render.resolution_x=W;sc.render.resolution_y=H
mt=bpy.data.materials.new('m');mt.use_nodes=True;t=mt.node_tree;b=t.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=.28
if os.path.exists(D+key+'.webp'):
    im=t.nodes.new('ShaderNodeTexImage');im.image=bpy.data.images.load(D+key+'.webp');t.links.new(im.outputs[0],b.inputs['Base Color'])
g=t.nodes.new('ShaderNodeNewGeometry');mx=t.nodes.new('ShaderNodeMixShader');em=t.nodes.new('ShaderNodeEmission');em.inputs[0].default_value=(1,0,1,1);t.links.new(g.outputs['Backfacing'],mx.inputs[0]);t.links.new(b.outputs[0],mx.inputs[1]);t.links.new(em.outputs[0],mx.inputs[2]);t.links.new(mx.outputs[0],t.nodes['Material Output'].inputs[0])
OB={}
for n,p in J['parts'].items():
    o,v,i=p['o'],p['v'],p['i'];P=np.frombuffer(B,'<i2',v*4,o).reshape(-1,4)[:,:3]*p['s'];o+=v*8;N=np.frombuffer(B,'i1',v*4,o).reshape(-1,4)[:,:3]/127.;o+=v*4;U=np.frombuffer(B,'<u2',v*2,o).reshape(-1,2)/65535.;o+=v*4;I=np.frombuffer(B,'<u2',i,o).reshape(-1,3)
    m=bpy.data.meshes.new(n);m.from_pydata([(a,-c,b9) for a,b9,c in P.tolist()],[],I.tolist());uv=m.uv_layers.new();uv.data.foreach_set('uv',np.stack([U[I.ravel(),0],1-U[I.ravel(),1]],1).astype('f').ravel());m.normals_split_custom_set_from_vertices([(a,-c,b9) for a,b9,c in N.tolist()]);m.materials.append(mt);x=bpy.data.objects.new(n,m);sc.collection.objects.link(x);OB[n]=x;x.hide_render=n=='far'
from mathutils import Matrix,Vector
R3=json.load(open(S+'/dev56/src/fleet58.json'))[key]['parts']
def place(n,ang=0):
    p=R3[n];o=p.get('p');
    if o is None:return
    M=Matrix.Translation((o[0],-o[2],o[1]))
    if ang and 'a' in p:a=p['a'];M=M@Matrix.Rotation(ang,4,Vector((a[0],-a[2],a[1])))
    OB[n].matrix_world=M
gr=bpy.data.meshes.new('g');z=-J['ax'];gr.from_pydata([(-300,-300,z),(300,-300,z),(300,300,z),(-300,300,z)],[],[(0,1,2,3)]);go=bpy.data.objects.new('g',gr);sc.collection.objects.link(go);gm=bpy.data.materials.new('g');gm.use_nodes=True;gm.node_tree.nodes['Principled BSDF'].inputs[0].default_value=(.16,.16,.155,1);gm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.9;gr.materials.append(gm)
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.42,.62,.95,1);w.node_tree.nodes['Background'].inputs[1].default_value=.8;l=bpy.data.lights.new('s','SUN');l.energy=3.6;l.angle=.01;l.color=(1,.94,.84);lo=bpy.data.objects.new('s',l);lo.rotation_euler=(math.radians(50),0,math.radians(35));sc.collection.objects.link(lo)
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);sc.collection.objects.link(co);sc.camera=co;cam.clip_end=2000;fs=[]
for k,a in enumerate(sys.argv[3:]):
    q=a.split();c,tg=[tuple(map(float,x.split(','))) for x in q[:2]];cam.lens=float(q[2]);fl='flaps' in q
    for n in R3:
        if n=='far':continue
        an=0
        if fl:an=math.radians(-32) if n.startswith('flap') else math.radians(45) if n.startswith('spo') else 0
        place(n,an);OB[n].hide_render='far' in q or (n.startswith('gear') and 'gearup' in q)
    OB['far'].hide_render='far' not in q
    C=Vector((c[0],-c[2],c[1]));T=Vector((tg[0],-tg[2],tg[1]));co.location=C;co.rotation_euler=(T-C).to_track_quat('-Z','Y').to_euler();sc.render.filepath='/tmp/claude-0/_lk%d.png'%k;bpy.ops.render.render(write_still=True);fs.append(sc.render.filepath)
from PIL import Image
n=len(fs);c=2 if n>1 else 1;I=Image.new('RGB',(W*c,H*((n+c-1)//c)));[I.paste(Image.open(f).convert('RGB'),((i%c)*W,(i//c)*H)) for i,f in enumerate(fs)];I.save(out,quality=88)
