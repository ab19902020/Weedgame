# stv.py london|bristol "NAME:E,N,bearing[,height[,dist[,lookheight[,fov]]]]" : camera lines from map coordinates, looking along a bearing
import sys,math
O={'london':(534594,170975),'bristol':(371000,167720)}[sys.argv[1]]
for a in sys.argv[2:]:
    n,v=a.split(':');v=[float(t) for t in v.split(',')]+[None]*7;E,N,b=v[:3];h=v[3] or 2.2;d=v[4] or 60;t=v[5] if v[5] is not None else h+3;f=v[6] or 62
    x=(E-O[0])/.999677;z=-(N-O[1])/.999677;b=math.radians(b);print(f"{n}|{x:.1f}|{h}|{z:.1f}|{x+math.sin(b)*d:.1f}|{t}|{z-math.cos(b)*d:.1f}|{f:.0f}")
