function valid916(t){
  const obj=o=>o&&typeof o==="object"&&!Array.isArray(o)
  return !!(obj(t)&&Array.isArray(t.brothers)&&t.brothers.length&&t.brothers.every(b=>obj(b)&&Number.isFinite(b.x)&&Number.isFinite(b.z)&&Math.abs(b.x)<1e6&&Math.abs(b.z)<1e6)&&
    (t.active==null||Number.isInteger(t.active)&&t.active>=0&&t.active<t.brothers.length)&&
    (t.vehicles==null||Array.isArray(t.vehicles)&&t.vehicles.every(v=>obj(v)&&typeof v.id==="string"&&Number.isFinite(v.x)&&Number.isFinite(v.z)))&&
    (t.taken==null||Array.isArray(t.taken))&&(t.world==null||obj(t.world)))
}
function import916(data,storage){
  const slots=[SV63,slot63(SV63,"fresh")],entries=Object.entries(data.keys).filter(([k,v])=>k.startsWith("greenCounty.")&&!dWt.test(k)&&typeof v==="string")
  for(const k of slots)if(k in data.keys&&!WF(data.keys[k]))throw Error("Damaged save slot. Nothing was imported.")
  if(!data.keys["greenCounty.mode"])entries.push(["greenCounty.mode",data.keys[SV63]?"dev":"fresh"])
  for(const m of ["fresh","dev"])if(data.keys[slot63(SV63,m)])entries.push([slot63(NG63,m),null])
  const prev=new Map(entries.map(([k])=>[k,storage.getItem(k)]))
  try{
    for(const [k,v] of entries)v==null?storage.removeItem(k):storage.setItem(k,v)
  }catch(e){
    // Release the new allocations before restoring the old values.
    for(const [k] of prev)storage.removeItem(k)
    for(const [k,v] of prev)if(v!=null)storage.setItem(k,v)
    throw Error("Import failed. Previous saves restored. Check available storage.")
  }
}
function world916(w){
  const seg=w?.seg
  return !!(w&&Number.isFinite(w.t)&&Number.isFinite(w.scale)&&Number.isFinite(w.windDir)&&
    seg&&Number.isFinite(seg.start)&&Number.isFinite(seg.len)&&seg.len>0&&
    Object.hasOwn(gd,seg.state)&&(seg.prev==="custom"||Object.hasOwn(gd,seg.prev)))
}
