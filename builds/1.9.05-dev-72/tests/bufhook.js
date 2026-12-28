// labels every graphics buffer and remembers who made it and who destroyed it
const d=window.DEV;window.BH={n:0,made:{},gone:{}};const cb=d.createBuffer.bind(d);d.createBuffer=q=>{const l='B'+(++BH.n)+'/'+q.size;const b=cb({...q,label:l});BH.made[l]=new Error().stack.split('\n').slice(2,9).map(s=>s.trim().slice(0,110)).join(' < ');return b};
const P=GPUBuffer.prototype,od=P.destroy;P.destroy=function(){BH.gone[this.label]=new Error().stack.split('\n').slice(2,12).map(s=>s.trim().slice(0,110)).join(' < ');return od.call(this)};return 'hooked'
