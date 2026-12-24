# (dev-57) every shop has a sign of its own; every city its own colours, lettering and names
A='app.js';W='worker.js'
isles=src('isles57.js');signs=src('signs57.js')
rep(A,'var kD=176,',isles+'\n'+signs+'\nvar kD=240,')
rep(A,'aM(0,"#16324F");function Edt(){','aM(0,"#16324F");for(const k in SGN57)SGN57[k].slice(1).forEach((q,i)=>aM(SGN57[k][0]+i,q[0]));function Edt(){')
rep(A,'if(o14>=168&&o14<176){','if(o14>=176){const q=brand57(o14);if(q)return{...s,id:o14,bg:q[0],fg:q[1]}}if(o14>=168&&o14<176){')
rep(A,'s=o14.pub?"pub":o14.eat||"indie",i=dUt[s]','s=o14.pub?"pub":o14.eat||"indie",i=o14.id>=176&&SGF57[o14.id-176>>4]||dUt[s]')
rep(W,'var Ss=176,',isles+'\n'+signs+'\nvar Ss=240,')
rep(W,'Se.forEach((t,e)=>Ao(128+e,t[0]));','for(const k in SGN57)SGN57[k].slice(1).forEach((q,i)=>Ao(SGN57[k][0]+i,q[0]));Se.forEach((t,e)=>Ao(128+e,t[0]));')
rep(W,'Co(Ms[Math.abs(Math.floor(Ut*7+et))%Ms.length],!0)),','Co(shopName57(isle57(t.ix,t.iz),t.ix,t.iz,et),!0)),')
rep(W,'let eo=!!(d0&&d0.canopy),S0=eo?','if(d0)d0=cityBrand57(d0,isle57(t.ix,t.iz),mix57(t.ix,t.iz,et)>>>5);let eo=!!(d0&&d0.canopy),S0=eo?')
rep(W,'F=s.id>=128&&s.id<=143||','F=s.id>=128&&s.id<=143||s.id>=176||')
rep(W,'rt=G?zo[(c>>>25)%zo.length]:""','rt=G?shopName57(isle57(e>>8,n>>8),e>>8,n>>8,700+s.length*2):""')
rep(W,'name:ot<0?rt:zo[((c>>>25)+1+(c>>>10)%47)%zo.length]','name:ot<0?rt:shopName57(isle57(e>>8,n>>8),e>>8,n>>8,701+s.length*2)')

rep(W,'k0=t.bn&&t.bn[et]||g0&&dt.name||""','k0=clean57(t.bn&&t.bn[et])||g0&&dt.name||""')
