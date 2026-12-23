#!/bin/bash
# lapshots.sh PORT i… : put the car at points round the lap, driver's view, and take a photo
P=$1; shift; for i in "$@"; do timeout 45 ./ev.sh $P "window.auto55=false;const R=GC.racing.race,V=R.V,n=$i,m=(n+1)%V.n;GC.racing.placeCar(R.me.v,V.X[n],V.Z[n],Math.atan2(V.Z[m]-V.Z[n],V.X[m]-V.X[n]),V.Y[n]);R.me.i=n;GC.brothers.cam.car=3;await Q.frames(3);return R.state" >/dev/null; timeout 40 ./ev.sh $P shot lap$i >/dev/null; done; ls ../shots/lap*.jpg | wc -l
