# every shop its own sign: real typefaces, sixteen kinds of sign, colours of its own front
A='app.js'
before(A,'var pF=class{constructor(){this.canvas=document.createElement("canvas"),this.canvas.width=Jc',src('fonts76.js')+src('sign76.js'))
rep(A,'Jc=2048,p1=4096,IA=336,Xa=42,','Jc=4096,p1=2048,IA=448,Xa=56,')
# the small posters keep their drawing, a third larger
rep(A,'o14.save(),o14.translate(e,s),o14.fillStyle=r,o14.fillRect(0,0,Xa,Xa)','o14.save(),o14.translate(e,s),o14.scale(Xa/42,Xa/42),o14.fillStyle=r,o14.fillRect(0,0,42,42)')
rep(A,'a=Sdt((n?Tdt(+n,i):null)||s$(i,true)||{...KVt,label:i}),','a=style76((n?Tdt(+n,i):null)||s$(i,true)||{...KVt,id:300,label:i,font:null}),')
rep(A,'let l=s%hm*IA,c=Math.floor(s/hm)*Xa,h=this.ctx;h.save(),h.beginPath(),h.rect(l,c,IA,Xa),h.clip(),h.clearRect(l,c,IA,Xa),h.translate(l,c),h.scale(dF,dF),eQt(h,256,32,a.label||i,a),h.restore(),this.dirty=true,this.rows.add(Math.floor(s/hm));','let l=s%hm*IA,c=Math.floor(s/hm)*Xa;this.paint76(s,i,a);')
rep(A,'canopy:!!a.canopy,pub:!!a.pub,blade:null,seed:Nk(i)}','canopy:!!a.canopy,pub:!!a.pub,blade:null,seed:Nk(i),st:a}')
rep(A,'allocBlade(t,e){let s=this.bladeFree.shift()','paint76(s,i,a){const l=s%hm*IA,c=Math.floor(s/hm)*Xa,h=this.ctx;h.save(),h.beginPath(),h.rect(l,c,IA,Xa),h.clip(),h.clearRect(l,c,IA,Xa),h.translate(l,c),h.scale(dF,dF),paintSign76(h,256,32,String(a.label||i),a),h.restore(),this.dirty=true,this.rows.add(Math.floor(s/hm));const u=this.byText.get(i);if(u?.blade){const q=u.blade.id-gX,d=q>>3;h.save();h.beginPath();h.rect(d%hm*IA+(q&7)*Xa,Math.floor(d/hm)*Xa,Xa,Xa);h.clip();h.clearRect(d%hm*IA+(q&7)*Xa,Math.floor(d/hm)*Xa,Xa,Xa);h.translate(d%hm*IA+(q&7)*Xa,Math.floor(d/hm)*Xa);h.scale(dF,dF);blade76(h,32,String(a.label||i),a);h.restore();this.rows.add(Math.floor(d/hm))}}allocBlade(t,e){let s=this.bladeFree.shift()')
rep(A,'l.scale(dF,dF),iQt(l,32,t,e),l.restore()','l.scale(dF,dF),blade76(l,32,t,e),l.restore()')
rep(A,'this.byText=new Map,this.slotText=new Map,this.refs=new Map,this.blades=new Map,','this.byText=new Map,this.slotText=new Map,this.refs=new Map,this.blades=new Map,loadFonts76().then(()=>redraw76(this)),')
