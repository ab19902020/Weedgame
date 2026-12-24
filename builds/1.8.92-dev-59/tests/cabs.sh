#!/bin/bash
# cabs.sh PORT OUT model... : the driver's view of each model on one sheet, 12 models a call
P=$1;O=$2;shift 2;rm -f ../shots/$O.jpg;L=$(printf "'%s'," "$@"); ./sheet.sh $P $O "Q.hud(false);const S=Q.sheet(4,480,216);for(const m of [$L]){try{await Q.sit(m)}catch(e){}await S.add(m+(GC.brothers.vehicleOf(GC.brothers.me)?.camInside?'':' NOT INSIDE'))}return S.url()"
