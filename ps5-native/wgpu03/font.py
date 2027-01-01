from PIL import Image,ImageDraw,ImageFont
import sys
font=ImageFont.truetype(sys.argv[1],36)
im=Image.new('L',(768,288))
draw=ImageDraw.Draw(im)
for i in range(96):
 draw.text((48*(i%16),48*(i//16)+36),chr(32+i),font=font,fill=255,anchor='ls')
with open(sys.argv[2],'wb') as f:
 f.write(bytes([int(font.getlength(chr(i+32))) for i in range(96)]))
 f.write(im.tobytes())
