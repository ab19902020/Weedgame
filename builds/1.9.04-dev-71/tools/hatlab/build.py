import re
S='/tmp/claude-0/s/402911906921/scratchpad/'
f=open(S+'dev56/src/faces92.js').read();h=open(S+'dev56/src/cloth92.js').read()+open(S+'dev56/src/hats92.js').read()+open(S+'dev56/src/gear92.js').read()
a=open(S+'www_t/app.js').read();i=a.find('var RM45=');i=i if i>=0 else a.find('RM45={');j=a.find('  hats:{\n');i=a.rfind('RM45={',0,j);hats=a[i+6:a.find('\n};',j)]
pre='''import*as ae from "three/webgpu";import{GLTFLoader}from"/npm92/node_modules/three/examples/jsm/loaders/GLTFLoader.js";
const T=ae.TSL;const{BufferGeometry:Zt,Float32BufferAttribute:Pt,BufferAttribute:ee,InstancedBufferGeometry:io,InstancedBufferAttribute:es,MeshStandardNodeMaterial:vt,SkinnedMesh:Kd,Mesh:at,CanvasTexture:Ae,DataTexture:zs,Group:Gt,Color:Lt,SRGBColorSpace:ie,DoubleSide:Ot,DynamicDrawUsage:ve}=ae;const sn=ae.LinearMipmapLinearFilter,fs=ae.LinearFilter;
const pe=T.texture,re=T.uv,H=T.vec3,z=T.float,It=T.vec2,ke=T.vec4,Q=T.mix,K=T.smoothstep,V=T.step,Te=T.attribute,Bt=T.uniform,fe=T.length,$t=T.dot,Ta=T.cross,Ie=T.normalize,yt=T.max,le=T.floor,Jn=T.varying,Ue=T.Fn,Je=T.cos,kt=T.sin,de=T.positionWorld,qe=T.cameraPosition,Yn=T.normalWorld;const Sa=()=>z(1),Ji=()=>H(.02,.022,.026);const P={quality:"high"},im=x=>x,M0=x=>x,oc=x=>x;let W58=48,ROWS58=64,IN58,PPL58,skin92;
const RM45={'''+hats+'''
};
'''
post=open(S+'qa/hatlab/lab.js').read()
open(S+'qa/hatlab/page.js','w').write(pre+f+h+post)
open(S+'qa/hatlab/index.html','w').write('<!doctype html><meta charset=utf8><style>body{margin:0;background:#889}</style><script type=importmap>{"imports":{"three":"/npm92/node_modules/three/build/three.webgpu.js","three/webgpu":"/npm92/node_modules/three/build/three.webgpu.js","three/tsl":"/npm92/node_modules/three/build/three.tsl.js"}}</script><script type=module src=page.js></script>')
