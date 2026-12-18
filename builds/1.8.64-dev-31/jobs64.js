function officer64(p){
 if(!p.officer||!p.look||p.fixed64===p.look)return;
 p.fixed64=p.look;p.hiVis=false;
 const old=p.look;
 p.look={...old,top:0x182637,top2:0x304456,legs:0x172334,cap:!!(p.hat||old.cap),hood:false,bag:false,backpack:false,outfit:0,work:true,citizen:null};
 delete p.look._acc;p.fixed64=p.look
}
function shop64(g,site,cash,jewel,repeat){
 const j=g.interiors?.bankJobs;
 if(!j||repeat||!Number.isFinite(site.dx+site.dz))return;
 const me=g.brothers.me,r=j.run49;
 if(r&&!r.shop64)return;
 if(r&&(r.owner!==me||r.visited.has(site.id)))return;
 const job=j.run49??={shop64:true,owner:me,start:g.time,sum:0,visited:new Set(),piles:0,boxes:0,combo:0};
 job.visited.add(site.id);job.sum+=cash;job.last=g.time;job.site=site;job.id=site.id;
 job.combo+=Math.round(cash*(jewel?.23:.35))+Math.min(600,150*(job.visited.size-1));job.ui=0;
 g.haptics?.tick?.()
}
function bonus64(r,elapsed,me){
 if(r.shop64)return r.combo;
 return (r.combo||0)+(r.piles===3?8500:0)+(r.boxes===3?4500:0)+(elapsed<=65?3500:0)+1500+
 (r.safe64&&r.window64?2250:0)+(r.hp64!=null&&me.hp>=r.hp64&&!r.hurt64?2000:0)
}
