# look.py KIND : the finished creature lit and drawn by Blender, front / side / face
import sys,numpy as np,bpy,math;kind=sys.argv[1];lod=sys.argv[2] if len(sys.argv)>2 else ''
d=np.load(f'out/{kind}.npz');P,N,UV,I=[d[k+lod] for k in('P','N','UV','I')]
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
m=bpy.data.meshes.new('z');Z=np.stack([P[:,0],-P[:,2],P[:,1]],1);m.from_pydata(Z.tolist(),[],I.tolist());uv=m.uv_layers.new();uv.data.foreach_set('uv',UV[I.ravel()].ravel());m.shade_smooth();NZ=np.stack([N[:,0],-N[:,2],N[:,1]],1);m.normals_split_custom_set_from_vertices(NZ.tolist());o=bpy.data.objects.new('z',m);sc.collection.objects.link(o)
M=bpy.data.materials.new('m');M.use_nodes=True;t=M.node_tree;b=t.nodes['Principled BSDF'];ia=t.nodes.new('ShaderNodeTexImage');ia.image=bpy.data.images.load(f'{__import__("os").getcwd()}/out/{kind}_a.png');t.links.new(ia.outputs[0],b.inputs['Base Color'])
ib=t.nodes.new('ShaderNodeTexImage');ib.image=bpy.data.images.load(f'{__import__("os").getcwd()}/out/{kind}_n.png');ib.image.colorspace_settings.name='Non-Color';sp=t.nodes.new('ShaderNodeSeparateColor');t.links.new(ib.outputs[0],sp.inputs[0]);cb=t.nodes.new('ShaderNodeCombineColor');t.links.new(sp.outputs[0],cb.inputs[0]);t.links.new(sp.outputs[1],cb.inputs[1])
# blue put back from x and y
mt=t.nodes.new('ShaderNodeValToRGB');cb.inputs[2].default_value=.93;nm=t.nodes.new('ShaderNodeNormalMap');t.links.new(cb.outputs[0],nm.inputs['Color']);t.links.new(nm.outputs[0],b.inputs['Normal']);t.links.new(sp.outputs[2],b.inputs['Roughness']);m.materials.append(M)
def light(p,e,c,s=.3):l=bpy.data.lights.new('l','AREA');l.energy=e;l.color=c;l.size=s;x=bpy.data.objects.new('l',l);x.location=p;sc.collection.objects.link(x);v=__import__('mathutils').Vector((0,0,1.4))-x.location;x.rotation_euler=v.to_track_quat('-Z','Y').to_euler()
light((-.9,-2.2,2.3),62,(1,.93,.82));light((1.8,1.0,2.2),75,(.35,.75,.85),.5);light((-1.6,1.3,1.0),32,(1,.25,.12),.5)
w=bpy.data.worlds.new('w');sc.world=w;w.color=(.012,.016,.018)
sc.render.engine='CYCLES';sc.cycles.samples=24;sc.cycles.use_denoising=True;sc.cycles.device='CPU';sc.view_settings.view_transform='Standard'
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c'));sc.collection.objects.link(cam);sc.camera=cam
hy=1.72 if kind!='boss' else 1.76
from PIL import Image;S=[]
for i,(a,D,y,f,W) in enumerate(((0,4.3,.98,34,600),(48,3.6,.98,34,420),(180,3.6,.98,34,420),(12,.72,hy,34,760),(62,.72,hy,34,560))):
    r=math.radians(a);cam.location=(D*math.sin(r),-D*math.cos(r),y+(.1 if D<1 else .25));cam.data.angle=math.radians(f);v=__import__('mathutils').Vector((0,-.02,y))-cam.location;cam.rotation_euler=v.to_track_quat('-Z','Y').to_euler();sc.render.resolution_x=W;sc.render.resolution_y=760;cam.data.sensor_fit='VERTICAL';sc.render.filepath=f'/tmp/claude-0/zr{kind}{i}.png';bpy.ops.render.render(write_still=True);S.append(Image.open(sc.render.filepath).convert('RGB'))
T=Image.new('RGB',(sum(s.width for s in S),760));x=0
for s in S:T.paste(s,(x,0));x+=s.width
T.save(f'out/{kind}{lod}_l.jpg',quality=88)
