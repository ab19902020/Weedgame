import subprocess,glob,os,sys
sys.path=[p for p in sys.path if p]
S=os.path.dirname(os.path.abspath(__file__));F=S+'/fonts76'
want={ # file: weight
'bebas-neue':400,'lobster':400,'pacifico':400,'playfair-display':700,'abril-fatface':400,'alfa-slab-one':400,'righteous':400,'bungee':400,'monoton':400,'oleo-script':700,'yellowtail':400,'fredoka':700,'titan-one':400,'luckiest-guy':400,'bangers':400,'cinzel':700,'cinzel-decorative':700,'unifrakturcook':700,'limelight':400,'fascinate-inline':400,'special-elite':400,'staatliches':400,'archivo-black':400,'rubik-mono-one':400,'paytone-one':400,'great-vibes':400,'kaushan-script':400,'chango':400,'ultra':400,'rye':400,'sancreek':400,'graduate':400,'black-ops-one':400,'russo-one':400,'audiowide':400,'orbitron':700,'press-start-2p':400,'shrikhand':400,'bowlby-one-sc':400,'fugaz-one':400,'passion-one':700,'knewave':400,'londrina-solid':400,'caprasimo':400,'gravitas-one':400,'poiret-one':400,'federo':400,'berkshire-swash':400,'emilys-candy':400,'baloo-2':700,'dela-gothic-one':400,'modak':400,'kalam':700,'courgette':400,'satisfy':400,'sedgwick-ave-display':400}
os.makedirs(F+'/out',exist_ok=True);tot=0
for n,w in want.items():
    g=[f for f in glob.glob(f'{F}/dl/{n}/**/*latin-{w}-normal.woff2',recursive=True) if 'latin-ext' not in f] or [f for f in glob.glob(f'{F}/dl/{n}/**/*latin-*-normal.woff2',recursive=True) if 'latin-ext' not in f]
    if not g: print('MISSING',n);continue
    o=f'{F}/out/{n}.woff2'
    subprocess.run([S+'/fv/bin/python','-I','-m','fontTools.subset',g[0],'--output-file='+o,'--flavor=woff2','--unicodes=U+0020-007E,U+00A3,U+00B7,U+00C9,U+00E9,U+2019,U+00D7','--layout-features=kern,liga','--no-hinting','--desubroutinize'],check=True,stderr=subprocess.DEVNULL)
    s=os.path.getsize(o);tot+=s;print(n,s,end='; ')
print('\nTOTAL',tot,len(want))
