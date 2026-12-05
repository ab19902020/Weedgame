"""Original cabinet art, table layouts and woven carpet. Run with Pillow."""
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
from math import sin,cos,pi
import random
OUT=Path(__file__).resolve().parent/'textures'
OUT.mkdir(exist_ok=True)
def font(n,serif=False):
    return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVu'+('Serif' if serif else 'Sans')+'-Bold.ttf',n)
def txt(d,xy,s,n,fill='#f7dfaa',serif=False):
    d.text(xy,s,fill=fill,font=font(n,serif),anchor='mm')
def save(im,name): im.convert('RGB').save(OUT/(name+'.png'),optimize=True)
gold='#e6bd77'
themes=[('Prism Vale','prism','#193d55','#60d5b8'),('Corsair Gold','corsair','#092b39','#efaa5b'),('Lunar Vault','lunar','#21153e','#b7a4ff'),('Orchard Sevens','orchard','#502038','#ffb28d'),('Crown Draw','draw','#173831','#d6b676')]
for idx,(name,key,bg,accent) in enumerate(themes):
    im=Image.new('RGB',(512,512),bg); d=ImageDraw.Draw(im); rnd=random.Random(idx)
    for i in range(65):
        x=rnd.randrange(512);y=rnd.randrange(300);d.ellipse((x,y,x+2,y+2),fill=gold)
    if idx==0:
        for i,c in enumerate(['#ee7887','#eda353','#f6dc85','#80d2a6','#6799d1','#a987d8']):d.arc((85+i*10,28+i*10,430-i*10,355-i*10),185,355,fill=c,width=11)
    elif idx==1:
        d.polygon([(146,170),(360,170),(320,200),(180,198)],fill=gold);d.line((256,52,256,178),fill=gold,width=5)
        for x,h in [(246,65),(264,90)]:d.polygon([(x,h),(x,157),(x+(-72 if x<256 else 64),150)],fill=accent)
    elif idx==2:
        d.ellipse((202,50,314,162),fill=gold);d.ellipse((228,35,340,147),fill=bg)
        d.arc((135,114,375,178),10,178,fill=accent,width=4)
    elif idx==3:
        for x,y in [(210,142),(281,153)]:d.ellipse((x-32,y-30,x+32,y+30),fill='#ee5560');d.line((x,y-25,258,51),fill='#9ad07d',width=6)
    else:
        for x,v in [(180,'Q'),(242,'K'),(304,'A')]:d.rounded_rectangle((x-23,70,x+23,158),6,fill='#eeddb6');txt(d,(x,112),v,29,'#722e35',True)
    d.rounded_rectangle((10,12,502,500),18,outline=gold,width=3)
    txt(d,(256,227),name.upper(),40,serif=True);txt(d,(256,267),'K I L N   &   C R O W N',17,accent)
    for i,v in enumerate(['VII','★','VII']):
        x=51+143*i;d.rounded_rectangle((x,305,x+121,415),8,fill='#f7e5bd',outline=gold,width=4);txt(d,(x+60,360),v,43,'#702f38',True)
    txt(d,(256,456),'DRAW FIVE' if idx==4 else 'THREE REELS',17,accent);save(im,key)
for typ in ['roulette','blackjack','poker','baccarat']:
    im=Image.new('RGB',(1024,512),'#27483f' if typ!='roulette' else '#62303f');d=ImageDraw.Draw(im)
    d.rounded_rectangle((12,12,1012,500),48,outline=gold,width=4);txt(d,(512,71),'K I L N   &   C R O W N',28)
    if typ=='roulette':
        for i in range(36):
            col,row=divmod(i,3);x=110+col*66;y=130+(2-row)*77
            d.rectangle((x,y,x+66,y+77),fill='#a54249' if (i+1) in [1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36] else '#252728',outline=gold);txt(d,(x+33,y+38),str(i+1),26)
        txt(d,(70,245),'0',40);txt(d,(510,424),'RED       •       BLACK       •       ODD       •       EVEN',25)
    else:
        txt(d,(512,177),{'poker':'THREE CARD POKER','baccarat':'BACCARAT','blackjack':'BLACKJACK'}[typ],58,serif=True)
        txt(d,(512,237),{'poker':'ANTE   •   PLAY','baccarat':'PLAYER   •   BANKER   •   TIE','blackjack':'BLACKJACK PAYS 3 TO 2'}[typ],21)
        for i in range(5):
            x=145+i*183;y=335+int(48*sin(i*pi/4));d.rounded_rectangle((x-42,y-31,x+42,y+31),10,outline=gold,width=3)
    save(im,typ)
im=Image.new('RGB',(256,256),'#392337');d=ImageDraw.Draw(im)
for x in range(-128,385,64):
    for y in range(-128,385,64):
        for k,c in [(55,'#644052'),(42,'#4e344a'),(22,'#966747')]:d.line([(x,y-k),(x+k,y),(x,y+k),(x-k,y),(x,y-k)],fill=c,width=2)
save(im,'carpet')

