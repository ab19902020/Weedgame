# 1.8.98: every city gets a motocross track, a go-kart track, nightclubs, banks, jewellers and grow houses
A='app.js';W='worker.js';T67=src('tracks67.js')
before(A,'var QX={flyover:',T67+'Object.assign(Hk,K67);')
rep(A,'street:"",town:"Hurst",estate:0}},_Qt=','street:"",town:"Hurst",estate:0},...QX67},_Qt=')
rep(A,'bank:.045}};for(let o14 of Object.values(PA))','bank:.045},...MT67};for(let o14 of Object.values(PA))')
rep(A,'y0:37,L:291.32}};var vF=8','y0:37,L:291.32},...MS67};var vF=8')
rep(A,'shale:[.8,.022]},Qqt','shale:[.8,.022],sand:[.88,.021]},Qqt')
before(W,'var qe={hollowwood:',T67) # the worker reads the motocross places before the kart ones: the data has to come first
before(W,'var Ka={flyover:','Object.assign(ts,K67);')
rep(W,'street:"",town:"Hurst",estate:0}},Ua=','street:"",town:"Hurst",estate:0},...QX67},Ua=')
rep(W,'bank:.045}};for(let t of Object.values(qe))','bank:.045},...MT67};for(let t of Object.values(qe))')
rep(W,'y0:37,L:291.32}};var pe=8','y0:37,L:291.32},...MS67};var pe=8')
# --- the buildings
before(A,'function rgTheme47(t){',src('sites67.js')+src('front67.js'))
rep(A,"['#42e8ff','#7066fc','AFTER HOURS',0,140]][t.club-1]","""['#42e8ff','#7066fc','AFTER HOURS',0,140],
 ['#ff2d55','#ffd166','LOUDER IN LONDON',3,152],['#ff8c1a','#5ee7ff','THREE ROOMS • ONE NIGHT',2,146],['#f8f2ff','#ff63d8','UNDER THE ARCHES',1,146],
 ['#ffd21a','#ff4d2e','COTTON CITY',4,142],['#7dffb0','#ffb000','SUBTRACT THE DAY',2,146],
 ['#ff5da2','#7ee8ff','EVERY LAST DROP',0,140],['#ff3b30','#ffe08a','DOWN THE STEPS',3,152],
 ['#00e0b8','#ff7a1a','BASS CAPITAL',1,146],['#ffb347','#4ce0ff','BELOW THE WATERLINE',4,142]][t.club-1]""")
rep(A,'half=[7.83,15.43,4.18,8.48,7.98,7.98][n-1],center=[-.36,0,0,.39,0,0][n-1];','half=FRONT67[n]?.[0]??[7.83,15.43,4.18,8.48,7.98,7.98][n-1],center=FRONT67[n]?.[1]??[-.36,0,0,.39,0,0][n-1];')
rep(A,"'#101829'][n-1];","'#101829'][(n-1)%6];")
rep(A,'[10,4,6,8,5,3][n-1]','[10,4,6,8,5,3][(n-1)%6]')
rep(A,'[0,0,1,2,1,2,0][venue]','[0,0,1,2,1,2,0][venue%7]')
rep(A,'for(let e of t)this._registerSite(e);for(let e of this._pendingExtra)','for(let e of t)this._registerSite(e);for(let e of SITES67)this._registerSite(e);for(let e of this._pendingExtra)')
rep(A,'s=(t.auto&&t.paint!=null&&(','s=((t.auto||t.snap67)&&t.paint!=null&&(')
rep(A,'if(t.auto&&t.paint!=null)return this.wallDoor54','if((t.auto||t.snap67)&&t.paint!=null)return this.wallDoor54')
rep(A,'&&!t.brothersHome&&t.auto&&t.doorX>0','&&!t.brothersHome&&(t.auto||t.snap67)&&t.doorX>0')
rep(A,'D54=t.auto?','D54=t.auto||t.snap67?')
rep(A,'"Greyfriars Bank":3817286','"Greyfriars Bank":3817286,Barkleys:0x00739f,"Floyds Bank":0x0b6b3e,NatBest:0x46246a,Hellifax:0x0a50a2,Sandtander:0xb81420,Nationwild:0x1e2c62,"Tee Ess Bee":0x1866b4,"HSB Sea":0x9c1622')
# the jewellers' own fascia; kart tracks with mown grass instead of a flat bright green
rep(A,'if(t.club)frontage59(A,t,l,c);','if(t.club)frontage59(A,t,l,c);if(t.jewel&&t.id>=8860&&t.id<=8868)jewel67(A,t,l,c);')
rep(A,'ct>0?p.quad(ft[0],ft[1],ft[2],ft[3],g):p.quad(ft[1],ft[0],ft[3],ft[2],g)','ct>0?p.quad(ft[0],ft[1],ft[2],ft[3],vg67(J)):p.quad(ft[1],ft[0],ft[3],ft[2],vg67(J))')
# somebody in every city who buys what comes out of the grow houses (and anything lifted)
rep(A,'where:"outside the kebab shop, Bracknell"}]','''where:"outside the kebab shop, Bracknell"},{name:"Ozzy",site:8862,side:-2.7,pay:1.2,where:"outside Bling & Bond, Covent Garden"},{name:"Mani",site:8864,side:-2.7,pay:1.15,where:"outside Cotton & Carat, Manchester"},{name:"Macca",site:8866,side:-2.7,pay:1.15,where:"outside Scouse & Sparkle, Liverpool"},{name:"Jinx",site:8868,side:-2.7,pay:1.15,where:"outside Brizzle Bling, Bristol"}]''')
