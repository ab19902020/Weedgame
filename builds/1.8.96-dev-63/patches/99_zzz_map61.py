# 1.8.94: the map reaches, shows and lets you pick places on every island (its northern edge was that of the first island, 5 km short of Manchester)
before(A,'function cityMap56(',src('map61.js')+'\n')
rep(A,'z1:7500},N9=.018,I9=3,','z1:7500},N9=.0078,I9=3,')
rep(A,'clamp(t){return t.x=Math.max(BI','clamp(t){BI.ok||limits61(this.G);return t.x=Math.max(BI')
rep(A,'<button id="mIsland">Island</button>','<button id="mIsland" aria-pressed="false">Islands</button>')
rep(A,'this.el("mIsland").onclick=()=>this.atlasUI.glide(-2e3,-1500,Math.max(.018,Math.min((innerWidth-48)/28500,(innerHeight-170)/15500)))','this.el("mIsland").onclick=()=>isles61(this)')
rep(A,'this.atlasUI.glide((u+f)/2,(p+m)/2,Math.max(.018,Math.min(2,','this.atlasUI.glide((u+f)/2,(p+m)/2,Math.max(N9,Math.min(2,')
# empty phone pages say so
rep(A,"""'<p class="phNote">Job invitations are saved in Messages.</p>'}
      <p class="phNote">Tap a name to ring them.</p>`""","""'<p class="phNote">Nobody saved yet. People with work for you will ring as you get about.</p>'}
      ${s.length?'<p class="phNote">Tap a name to ring them.</p>':""}`""")
rep(A,'''+"</small></span><em>Call</em></button>").join("")+"</div>"}''','''+"</small></span><em>Call</em></button>").join("")+"</div>"+(Object.keys(countyNotes).some(k=>inbox[k])?"":'<p class="phNote">No messages yet.</p>')}''')
rep(A,'let p=this.places.filter(w=>r>(w.rank>=5?0:','let p=r<.03?names61(this.G):this.places.filter(w=>r>(w.rank>=5?0:')
rep(A,'.find(C=>u(M,v+C,S+10,T+8));_!=null&&(t.strokeStyle=dr.halo','.find(C=>u(M,v+C,S+10,T+8));w.far&&(_??=0);_!=null&&(t.strokeStyle=dr.halo')
