# shop fronts and business signs only where the pavement meets the shop floor (they hung on the wall where a street falls away)
W='worker.js'
before(W,'const isl58=n?isle57(t.ix,t.iz):isle57(t.ix,t.iz);if(qt?.length&&!(ft[14]>.5)){','if(T0.length>1&&qt)T0=T0.filter(k=>k===x0||level86(qt[k],qt[(k+1)%qt.length],tt,o));\n')
before(W,'function Nr(t,e,n){','''function level86(a,b,y,gr){for(const k of[.12,.5,.88]){const g=gr(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k);if(g>-1e4&&(y-g>1.25||g-y>.95))return!1}return!0}
''')
rep(W,'h.signs=Nr(t,e,h.buildings.fascias||[])','t.gr86=x,h.signs=Nr(t,e,h.buildings.fascias||[]),t.gr86=null')
rep(W,'[f,h,c,u]=fit62\n','[f,h,c,u]=fit62\nif(t.gr86&&!level86([f,h],[c,u],t.base62[b]+t.hmin,t.gr86))continue\n')
