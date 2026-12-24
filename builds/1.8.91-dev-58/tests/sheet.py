import sys
from PIL import Image
f=[Image.open(p) for p in sys.argv[2:]];c=2 if len(f)>1 else 1;w,h=f[0].size;r=(len(f)+c-1)//c;s=Image.new('RGB',(w*c,h*r))
for i,m in enumerate(f):s.paste(m,((i%c)*w,(i//c)*h))
s.save(sys.argv[1],quality=88)
