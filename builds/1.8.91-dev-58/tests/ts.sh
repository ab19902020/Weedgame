#!/bin/bash
# ts.sh TAG "x,z,heading[,dip]" "hour:{settings} hour:{settings}…" [cols] : one place under several light settings -> shots/TAG.jpg (runs behind; poll the file)
cd "$(dirname "$0")"; ./sheet.sh ${P:-8095} $1 "Q.hud(false);Q.full?.();const[a,b,h,d]=[$2];await Q.stand(a,b,h,{dip:d??1});const S=Q.sheet(${4:-2},${W:-800},${H:-400});for(const t of '$3'.split(' ')){const i=t.indexOf(':'),o=Function('return '+t.slice(i+1))();await Q.lit(+t.slice(0,i),o);await S.add(t.slice(0,100))}return S.url()"
