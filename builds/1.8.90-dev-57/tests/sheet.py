import sys
from PIL import Image
S='/tmp/claude-0/s/402911906921/scratchpad/shots/'
o=sys.argv[1];n=sys.argv[2:];c=2 if len(n)>1 else 1;r=(len(n)+c-1)//c
im=Image.new('RGB',(960*c,432*r))
for i,k in enumerate(n): im.paste(Image.open(S+k+'.jpg').convert('RGB').resize((960,432)),((i%c)*960,(i//c)*432))
im.save(S+o+'.jpg',quality=88)
