import sys
from PIL import Image
o,*n=sys.argv[1:];S='/tmp/claude-0/s/402911906921/scratchpad/shots/'
im=Image.new('RGB',(1600,((len(n)+1)//2)*370))
for k,i in enumerate(n):im.paste(Image.open(S+i+'.jpg').resize((798,368)),(k%2*801,k//2*370))
im.save(S+o+'.jpg',quality=85)
