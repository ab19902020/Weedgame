# cst.py CITY from to dist height : camera lines from the sea towards the shore
import json,sys
J=json.load(open('/tmp/claude-0/coast.json'));c,a,b,d,h=sys.argv[1],*map(float,sys.argv[2:6])
for i,(x,z,nx,nz) in enumerate(J[c]):
    if a<=i<b: print(f"{c[:3]}{i}|{x+nx*d-nz*d*.35:.0f}|{h:.0f}|{z+nz*d+nx*d*.35:.0f}|{x-nx*20:.0f}|2|{z-nz*20:.0f}|62")
