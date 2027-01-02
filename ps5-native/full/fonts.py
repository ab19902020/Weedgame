"""Builds fonts/ from the Fontsource npm packages unpacked under argv[1] (each in its package name). Needs fonttools and brotli."""
import glob,os,shutil,sys
from fontTools import subset
from fontTools.ttLib import TTFont
here=os.path.dirname(os.path.abspath(__file__));src=sys.argv[1];www=here+'/../../game/www/'
text=''.join(open(www+f,encoding='utf8').read() for f in ['app.js','hud.css','art76.js'])
used={ord(c) for c in text if ord(c)>0xff}
def one(pattern):return sorted(glob.glob(f'{src}/{pattern}'))[-1]
def whole(pattern,name):
    f=TTFont(one(pattern));f.flavor=None;f.save(f'{here}/fonts/{name}')
def part(pattern,name,chars):
    f=TTFont(one(pattern));f.flavor=None;s=subset.Subsetter(subset.Options(layout_features=['*'],notdef_outline=True));s.populate(unicodes=chars);s.subset(f);f.save(f'{here}/fonts/{name}')
for style in 'normal','italic':
    for set_ in 'latin','latin-ext':whole(f'fontsource-variable-roboto-*/files/roboto-{set_}-wght-{style}.woff2',f'roboto-{set_}-{style}.ttf')
whole('fontsource-roboto-mono-*/files/roboto-mono-latin-400-normal.woff2','mono.ttf')
part('fontsource-noto-sans-symbols-2-*/files/*-symbols-400-normal.woff2','symbols.ttf',{c for c in used if c<0x1f000 and c not in (0x26a1,0x270b)})
part('fontsource-noto-sans-math-*/files/*-math-400-normal.woff2','math.ttf',used)
emoji={c for c in used if c>=0x1f000}|{0x26a1,0x270b,0xfe0f,0x2764,0x26a0}
part('fontsource-noto-color-emoji-*/files/*-400-normal.woff2','emoji-colour.ttf',emoji)
part('fontsource-variable-noto-emoji-*/files/*-wght-normal.woff2','emoji-line.ttf',emoji)
for p in 'fontsource-variable-roboto','fontsource-roboto-mono','fontsource-noto-sans-symbols-2','fontsource-noto-sans-math','fontsource-noto-color-emoji':shutil.copy(one(p+'-*/LICENSE'),f'{here}/fonts/LICENSE-{p[11:]}.txt')
