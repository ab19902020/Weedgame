// (dev-54) One front door per building. The wall decides where it is, and the inside is laid out from it.
// Houses keep their off-centre doors, bungalows get a central one, and shops, offices and warehouses keep clear of the corners.
function door54(site,shop,kind,O,seed,height,storey){
 if(site!=null)return site
 if(shop||kind===6||kind===7||kind===8){const m=kind===8?2.7:kind===6?3.7:2;return O<2*m+.3?.5:Math.min(O-m,Math.max(m,O*.72))/O}
 if(O<4.7||O>=5.2&&Math.round(height/Math.max(2.4,storey||2.7))<=1)return .5
 return seed%2?.27:.73
}
