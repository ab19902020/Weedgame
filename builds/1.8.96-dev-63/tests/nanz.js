const g=GC,m=g.brothers.me,o={};RUN.off();const O=g.outbreak;
g.phone.toggle(true);g.phone.go('outbreak');await W8(150);g.phone.body.querySelector('[data-act=escape][data-arg="'+window.MK+'"]').click();
const F='x y z heading speed vx vz px pz tx tz'.split(' ');const snap=p=>{const r={};for(const k in p){const v=p[k];if(typeof v==='number')r[k]=v;else if(typeof v==='string'||typeof v==='boolean')r[k]=v}return r};
let prev=new Map(),hit=null,n=0;const t0=performance.now();
while(performance.now()-t0<window.MS&&!hit){for(let i=0;i<12&&!hit;i++){prev=new Map(g.peds.list.map(p=>[p,snap(p)]));m.hp=100;MY(1/30,false);n++;for(const p of g.peds.list)if(!isFinite(p.x+p.z)){const a=prev.get(p)||{},b=snap(p);hit={id:p.id,step:n,new:!prev.has(p),me:[m.x,m.y,m.z],before:a,changed:Object.fromEntries(Object.entries(b).filter(([k,v])=>a[k]!==v).slice(0,40))};break}}await W8(0)}
o.n=n;o.zed=g.peds.list.filter(p=>p.infected).length;o.hit=hit;if(O.active&&!O.over)O.finish('test');document.querySelector('#lastLightEnd')?.remove();O.active=false;return JSON.stringify(o)
