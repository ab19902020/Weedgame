//! The 2D canvas: what the game draws its textures, signs, maps and dials with.
use crate::fonts;
use parley::{FontStyle,FontWeight,LayoutContext,StyleProperty,FontFamily,PositionedLayoutItem};
use peniko::kurbo::{self,PathEl};
use skrifa::{MetadataProvider,outline::{DrawSettings,OutlinePen},instance::{LocationRef,Size}};
use std::{cell::RefCell,collections::HashMap,rc::Rc,sync::Arc};
use tiny_skia::*;

#[derive(Clone)]
pub enum Ink{Flat(Color),Blend(Rc<RefCell<Ramp>>)}
pub struct Ramp{pub at:[f32;6],pub radial:bool,pub conic:bool,pub stops:Vec<(f32,Color)>}
#[derive(Clone)]
struct State{
    m:Transform,fill:Ink,stroke:Ink,alpha:f32,width:f32,cap:LineCap,join:LineJoin,miter:f32,dash:Vec<f32>,dash_at:f32,
    blend:BlendMode,shadow:Color,blur:f32,off:(f32,f32),filter:f32,smooth:bool,clip:Option<Arc<Mask>>,
    font:Rc<Face>,align:u8,base:u8,space:f32,
}
#[derive(PartialEq,Clone)]
struct Face{size:f32,weight:f32,italic:bool,family:String}
struct Word{path:Option<Path>,width:f32,up:f32,down:f32}
pub struct Canvas{pub pix:Pixmap,s:State,saved:Vec<State>,path:PathBuilder,start:Point,cur:Point,open:bool,pub dirty:bool}

pub fn color(s:&str)->Option<Color>{
    let c=peniko::color::parse_color(s.trim()).ok()?.to_alpha_color::<peniko::color::Srgb>().components;
    Color::from_rgba(c[0].clamp(0.,1.),c[1].clamp(0.,1.),c[2].clamp(0.,1.),c[3].clamp(0.,1.))
}
fn face(s:&str)->Option<Face>{
    let (mut weight,mut italic)=(400.,false);let s=s.trim();let mut at=0;
    for w in s.split_ascii_whitespace(){
        let here=w.as_ptr() as usize-s.as_ptr() as usize;at=here+w.len();
        match w{"italic"|"oblique"=>italic=true,"bold"=>weight=700.,"bolder"=>weight=900.,"normal"|"small-caps"=>{},"lighter"=>weight=300.,_=>{
            if let Ok(n)=w.parse::<f32>(){weight=n;continue}
            let unit=w.find(|c:char|!(c.is_ascii_digit()||c=='.'||c=='-'||c=='e'))?;
            let n:f32=w[..unit].parse().ok()?;let size=if w[unit..].starts_with("px"){n}else if w[unit..].starts_with("pt"){n*4./3.}else{n*16.};
            return Some(Face{size,weight,italic,family:s[at..].trim().to_string()});
        }}
    }
    let _=at;None
}
fn t(a:&[f64])->Transform{Transform::from_row(a[0] as f32,a[1] as f32,a[2] as f32,a[3] as f32,a[4] as f32,a[5] as f32)}

struct Pen<'a>{b:&'a mut PathBuilder,x:f32,y:f32,skew:f32}
impl Pen<'_>{fn p(&self,x:f32,y:f32)->(f32,f32){(self.x+x+y*self.skew,self.y-y)}}
impl OutlinePen for Pen<'_>{
    fn move_to(&mut self,x:f32,y:f32){let p=self.p(x,y);self.b.move_to(p.0,p.1)}
    fn line_to(&mut self,x:f32,y:f32){let p=self.p(x,y);self.b.line_to(p.0,p.1)}
    fn quad_to(&mut self,a:f32,b:f32,x:f32,y:f32){let (q,p)=(self.p(a,b),self.p(x,y));self.b.quad_to(q.0,q.1,p.0,p.1)}
    fn curve_to(&mut self,a:f32,b:f32,c:f32,d:f32,x:f32,y:f32){let (q,r,p)=(self.p(a,b),self.p(c,d),self.p(x,y));self.b.cubic_to(q.0,q.1,r.0,r.1,p.0,p.1)}
    fn close(&mut self){self.b.close()}
}
thread_local!{
    static WORDS:RefCell<HashMap<(String,String,u32),Rc<Word>>>=RefCell::new(HashMap::new());
    static LAY:RefCell<LayoutContext<()>>=RefCell::new(LayoutContext::new());
    static FACES:RefCell<HashMap<String,Option<Rc<Face>>>>=RefCell::new(HashMap::new());
}
/// The outline of a line of text with its left end and baseline at 0,0
fn word(f:&Face,text:&str,space:f32)->Rc<Word>{
    let key=(text.to_string(),format!("{} {} {} {} {}",f.size,f.weight,f.italic,f.family,fonts::round()),space.to_bits());
    if let Some(w)=WORDS.with_borrow(|w|w.get(&key).cloned()){return w}
    let text:String=text.chars().map(|c|if c.is_whitespace(){' '}else{c}).collect();
    let lay=fonts::with(|fc|LAY.with_borrow_mut(|lc|{
        let mut b=lc.ranged_builder(fc,&text,1.,false);
        let fam=if f.family.is_empty(){"sans-serif".into()}else{f.family.clone()+", sans-serif"};
        b.push_default(StyleProperty::FontFamily(FontFamily::from(fam.as_str())));
        b.push_default(StyleProperty::FontSize(f.size));b.push_default(StyleProperty::FontWeight(FontWeight::new(f.weight)));
        if f.italic{b.push_default(StyleProperty::FontStyle(FontStyle::Italic))}
        if space!=0.{b.push_default(StyleProperty::LetterSpacing(space))}
        b.push_default(StyleProperty::WhiteSpaceCollapse(parley::WhiteSpaceCollapse::Preserve));
        let mut l=b.build(&text);l.break_all_lines(None);l
    }));
    let mut b=PathBuilder::new();let (mut up,mut down,mut end)=(f.size*0.93,f.size*0.24,0f32);let mut first=true;
    for line in lay.lines(){for item in line.items(){let PositionedLayoutItem::GlyphRun(g)=item else{continue};
        let run=g.run();if first{let m=run.font_metrics();up=m.ascent;down=m.descent;first=false}
        end=end.max(g.offset()+g.advance());
        let Ok(font)=skrifa::FontRef::from_index(run.font().data.as_ref(),run.font().index) else{continue};
        let coords:Vec<skrifa::instance::NormalizedCoord>=run.normalized_coords().iter().map(|c|skrifa::instance::NormalizedCoord::from_bits(c.to_bits())).collect();
        let syn=run.synthesis();let skew=syn.skew().map_or(0.,|d|d.to_radians().tan());let out=font.outline_glyphs();
        let mut one=PathBuilder::new();let mut x=g.offset();
        for gl in g.glyphs(){if let Some(o)=out.get(skrifa::GlyphId::new(gl.id)){
            let _=o.draw(DrawSettings::unhinted(Size::new(run.font_size()),LocationRef::new(&coords)),&mut Pen{b:&mut one,x:x+gl.x,y:-gl.y,skew});}x+=gl.advance;}
        if let Some(p)=one.finish(){
            if syn.embolden()&&let Some(fat)=p.stroke(&Stroke{width:f.size/24.,..Default::default()},1.){b.push_path(&fat)}
            b.push_path(&p)
        }
    }}
    let w=Rc::new(Word{path:b.finish(),width:end,up,down});
    WORDS.with_borrow_mut(|m|{if m.len()>3000{m.clear()}m.insert(key,w.clone())});w
}

/// Three box blurs, which come close to a Gaussian
fn blur(p:&mut Pixmap,sigma:f32){
    let (w,h)=(p.width() as usize,p.height() as usize);let ideal=(4.*sigma*sigma+1.).sqrt();let mut lo=ideal.floor() as i32;if lo%2==0{lo-=1}
    let lo=lo.max(1);let m=((12.*sigma*sigma-(3*lo*lo+12*lo+9) as f32)/(-4*lo-4) as f32).round() as i32;
    let mut a=p.data().to_vec();let mut b=vec![0u8;a.len()];
    let pass=|src:&[u8],dst:&mut [u8],n:usize,lines:usize,step:usize,next:usize,r:i32|{
        let d=(2*r+1) as u32;
        for l in 0..lines{for c in 0..4{
            let at=|i:i32|if i<0||i>=n as i32{0}else{src[l*next+i as usize*step+c] as u32};
            let mut sum:u32=(0..=r).map(&at).sum();
            for i in 0..n as i32{dst[l*next+i as usize*step+c]=((sum+d/2)/d) as u8;sum=sum+at(i+r+1)-at(i-r)}
        }}
    };
    for i in 0..3{let r=(if i<m{lo}else{lo+2}-1)/2;if r<1{continue}pass(&a,&mut b,w,h,4,w*4,r);pass(&b,&mut a,h,w,w*4,4,r)}
    p.data_mut().copy_from_slice(&a);
}
fn halve(s:&Pixmap)->Pixmap{
    let (w,h)=(s.width().div_ceil(2).max(1),s.height().div_ceil(2).max(1));let mut d=Pixmap::new(w,h).unwrap();
    let (sw,sh)=(s.width() as usize,s.height() as usize);let a=s.data();let o=d.data_mut();
    for y in 0..h as usize{let (y0,y1)=(y*2,(y*2+1).min(sh-1));for x in 0..w as usize{let (x0,x1)=((x*2).min(sw-1),(x*2+1).min(sw-1));for c in 0..4{
        o[(y*w as usize+x)*4+c]=((a[(y0.min(sh-1)*sw+x0)*4+c] as u32+a[(y0.min(sh-1)*sw+x1)*4+c] as u32+a[(y1*sw+x0)*4+c] as u32+a[(y1*sw+x1)*4+c] as u32+2)/4) as u8}}}
    d
}
enum Src<'a>{Ink(&'a Ink,Transform),Pic(&'a Pixmap,Transform,bool)}
impl Src<'_>{
    fn paint(&self,alpha:f32,blend:BlendMode,dx:f32,dy:f32)->Option<Paint<'_>>{
        let shader=match self{
            Src::Pic(p,m,smooth)=>Pattern::new(p.as_ref(),SpreadMode::Pad,if *smooth{FilterQuality::Bilinear}else{FilterQuality::Nearest},alpha,m.post_translate(dx,dy)),
            Src::Ink(Ink::Flat(c),_)=>{let mut c=*c;c.apply_opacity(alpha);Shader::SolidColor(c)}
            Src::Ink(Ink::Blend(r),m)=>{
                let r=r.borrow();let m=m.post_translate(dx,dy);let a=r.at;
                let mut raw=r.stops.clone();raw.sort_by(|a,b|a.0.total_cmp(&b.0));
                let st:Vec<_>=raw.into_iter().map(|(p,mut c)|{c.apply_opacity(alpha);GradientStop::new(p,c)}).collect();
                if st.is_empty(){return None}
                if r.conic{SweepGradient::new(Point::from_xy(a[1],a[2]),0.,360.,st,SpreadMode::Pad,m.pre_rotate_at(a[0].to_degrees(),a[1],a[2]))}
                else if r.radial{RadialGradient::new(Point::from_xy(a[0],a[1]),a[2],Point::from_xy(a[3],a[4]),a[5],st,SpreadMode::Pad,m)}
                else{LinearGradient::new(Point::from_xy(a[0],a[1]),Point::from_xy(a[2],a[3]),st,SpreadMode::Pad,m)}?
            }
        };
        Some(Paint{shader,blend_mode:blend,anti_alias:true,..Default::default()})
    }
}
impl Canvas{
    pub fn new(w:u32,h:u32)->Self{
        let f=Rc::new(Face{size:10.,weight:400.,italic:false,family:"sans-serif".into()});
        Canvas{pix:Pixmap::new(w.clamp(1,16384),h.clamp(1,16384)).unwrap(),saved:vec![],path:PathBuilder::new(),start:Point::zero(),cur:Point::zero(),open:false,dirty:true,
        s:State{m:Transform::identity(),fill:Ink::Flat(Color::BLACK),stroke:Ink::Flat(Color::BLACK),alpha:1.,width:1.,cap:LineCap::Butt,join:LineJoin::Miter,miter:10.,dash:vec![],dash_at:0.,blend:BlendMode::SourceOver,shadow:Color::TRANSPARENT,blur:0.,off:(0.,0.),filter:0.,smooth:true,clip:None,font:f,align:0,base:0,space:0.}}
    }
    fn to(&self,x:f64,y:f64)->Point{let mut p=Point::from_xy(x as f32,y as f32);self.s.m.map_point(&mut p);p}
    fn go(&mut self,x:f64,y:f64){let p=self.to(x,y);if !(p.x.is_finite()&&p.y.is_finite()){return}self.path.move_to(p.x,p.y);self.start=p;self.cur=p;self.open=true}
    fn line(&mut self,x:f64,y:f64){if !self.ready(x,y){return}let p=self.to(x,y);if !(p.x.is_finite()&&p.y.is_finite()){return}self.path.line_to(p.x,p.y);self.cur=p}
    /// True when there is a point to carry on from
    fn ready(&mut self,x:f64,y:f64)->bool{if !self.open{self.go(x,y);return false}true}
    fn cubic(&mut self,a:[f64;6]){self.ready(a[0],a[1]);let (p,q,r)=(self.to(a[0],a[1]),self.to(a[2],a[3]),self.to(a[4],a[5]));self.path.cubic_to(p.x,p.y,q.x,q.y,r.x,r.y);self.cur=r}
    fn close(&mut self){if self.open{self.path.close();let p=self.start;self.path.move_to(p.x,p.y);self.cur=p}}
    fn ellipse(&mut self,x:f64,y:f64,rx:f64,ry:f64,rot:f64,a0:f64,a1:f64,ccw:bool){
        let full=std::f64::consts::TAU;let mut d=a1-a0;
        if !ccw{if d>=full{d=full}else if d<0.{d=d.rem_euclid(full)}}else if d<= -full{d= -full}else if d>0.{d= -((-d).rem_euclid(full))}
        let (sr,cr)=rot.sin_cos();let at=|t:f64|{let (s,c)=t.sin_cos();(x+rx*c*cr-ry*s*sr,y+rx*c*sr+ry*s*cr)};let tan=|t:f64|{let (s,c)=t.sin_cos();(-rx*s*cr-ry*c*sr,-rx*s*sr+ry*c*cr)};
        let p=at(a0);if self.open{self.line(p.0,p.1)}else{self.go(p.0,p.1)}
        let n=(d.abs()/(full/4.)-1e-9).ceil().max(0.) as usize;if n==0{return}let st=d/n as f64;let k=4./3.*(st/4.).tan();
        for i in 0..n{let (u,v)=(a0+st*i as f64,a0+st*(i+1) as f64);let (p,q,tp,tq)=(at(u),at(v),tan(u),tan(v));self.cubic([p.0+k*tp.0,p.1+k*tp.1,q.0-k*tq.0,q.1-k*tq.1,q.0,q.1])}
    }
    fn arc_to(&mut self,a:&[f64]){
        if !self.ready(a[0],a[1]){return}let Some(inv)=self.s.m.invert() else{return};let mut p=self.cur;inv.map_point(&mut p);
        let (x0,y0,x1,y1,x2,y2,r)=(p.x as f64,p.y as f64,a[0],a[1],a[2],a[3],a[4]);
        let (ax,ay,bx,by)=(x0-x1,y0-y1,x2-x1,y2-y1);let (la,lb)=(ax.hypot(ay),bx.hypot(by));let cross=ax*by-ay*bx;
        if la<1e-9||lb<1e-9||r<=0.||cross.abs()<1e-9{return self.line(x1,y1)}
        let ang=((ax*bx+ay*by)/(la*lb)).clamp(-1.,1.).acos();let d=r/(ang/2.).tan();
        let (px,py,qx,qy)=(x1+ax/la*d,y1+ay/la*d,x1+bx/lb*d,y1+by/lb*d);
        let h=(r*r+d*d).sqrt();let (mx,my)=(ax/la+bx/lb,ay/la+by/lb);let ml=mx.hypot(my);let (cx,cy)=(x1+mx/ml*h,y1+my/ml*h);
        self.ellipse(cx,cy,r,r,0.,(py-cy).atan2(px-cx),(qy-cy).atan2(qx-cx),cross>0.)
    }
    fn round(&mut self,a:&[f64]){
        let (x,y,w,h)=(a[0],a[1],a[2],a[3]);let mut r=[a[4],a[5],a[6],a[7]];
        let k=[w.abs()/(r[0]+r[1]).max(1e-9),w.abs()/(r[2]+r[3]).max(1e-9),h.abs()/(r[0]+r[3]).max(1e-9),h.abs()/(r[1]+r[2]).max(1e-9)].into_iter().fold(1.,f64::min);for v in &mut r{*v*=k}
        const K:f64=0.447715;let (sx,sy)=(w.signum(),h.signum());
        self.go(x+r[0]*sx,y);self.line(x+w-r[1]*sx,y);self.cubic([x+w-r[1]*K*sx,y,x+w,y+r[1]*K*sy,x+w,y+r[1]*sy]);
        self.line(x+w,y+h-r[2]*sy);self.cubic([x+w,y+h-r[2]*K*sy,x+w-r[2]*K*sx,y+h,x+w-r[2]*sx,y+h]);
        self.line(x+r[3]*sx,y+h);self.cubic([x+r[3]*K*sx,y+h,x,y+h-r[3]*K*sy,x,y+h-r[3]*sy]);
        self.line(x,y+r[0]*sy);self.cubic([x,y+r[0]*K*sy,x+r[0]*K*sx,y,x+r[0]*sx,y]);self.close()
    }
    fn quad(&self,x:f64,y:f64,w:f64,h:f64)->Option<Path>{
        let mut b=PathBuilder::new();for (i,(x,y)) in [(x,y),(x+w,y),(x+w,y+h),(x,y+h)].into_iter().enumerate(){let p=self.to(x,y);if !(p.x.is_finite()&&p.y.is_finite()){return None}if i==0{b.move_to(p.x,p.y)}else{b.line_to(p.x,p.y)}}b.close();b.finish()
    }
    fn outline(&self,p:&Path)->Option<Path>{
        let p=p.clone().transform(self.s.m.invert()?)?;self.outline_user(&p)
    }
    fn outline_user(&self,p:&Path)->Option<Path>{
        let s=&self.s;let k=PathStroker::compute_resolution_scale(&s.m);
        let dash=if s.dash.iter().any(|v|*v>0.){let mut d=s.dash.clone();if d.len()%2==1{d.extend(s.dash.iter())}StrokeDash::new(d,s.dash_at)}else{None};
        let st=Stroke{width:s.width,miter_limit:s.miter,line_cap:s.cap,line_join:s.join,dash:None};
        let o=match dash{Some(d)=>p.dash(&d,k)?.stroke(&st,k)?,None=>p.stroke(&st,k)?};o.transform(s.m)
    }
    fn put(&mut self,shape:&Path,rule:FillRule,src:&Src){
        self.dirty=true;let (w,h)=(self.pix.width(),self.pix.height());let s=self.s.clone();let clip=s.clip.as_deref();
        let b=shape.bounds();
        // Part of the canvas that a blurred or shadowed shape can reach, as a picture of its own
        let part=|dx:f32,dy:f32,sigma:f32|->Option<(Pixmap,i32,i32)>{
            let e=sigma*3.+2.;let x0=(b.left()+dx-e).floor().max(-e);let y0=(b.top()+dy-e).floor().max(-e);let x1=(b.right()+dx+e).ceil().min(w as f32+e);let y1=(b.bottom()+dy+e).ceil().min(h as f32+e);
            if x1<=x0||y1<=y0{return None}let (x0,y0)=(x0.floor(),y0.floor());
            let mut p=Pixmap::new((x1-x0).ceil() as u32,(y1-y0).ceil() as u32)?;
            p.fill_path(shape,&src.paint(s.alpha,BlendMode::SourceOver,0.,0.)?,rule,Transform::from_translate(dx-x0,dy-y0),None);
            if sigma>0.05{blur(&mut p,sigma)}Some((p,x0 as i32,y0 as i32))
        };
        if s.shadow.alpha()>0.&&(s.blur>0.||s.off!=(0.,0.))&&let Some((mut p,x,y))=part(s.off.0,s.off.1,s.blur/2.){
            let c=s.shadow.premultiply().to_color_u8();
            for q in p.data_mut().chunks_exact_mut(4){let a=q[3] as u32;for (v,k) in q.iter_mut().zip([c.red(),c.green(),c.blue(),c.alpha()]){*v=((a*k as u32+127)/255) as u8}}
            self.pix.draw_pixmap(x,y,p.as_ref(),&PixmapPaint{blend_mode:s.blend,..Default::default()},Transform::identity(),clip);
        }
        if s.filter>0.05{
            if let Some((p,x,y))=part(0.,0.,s.filter){self.pix.draw_pixmap(x,y,p.as_ref(),&PixmapPaint{blend_mode:s.blend,..Default::default()},Transform::identity(),clip)}
            return
        }
        // These change what lies outside the shape as well
        if matches!(s.blend,BlendMode::DestinationIn|BlendMode::SourceIn|BlendMode::SourceOut|BlendMode::DestinationAtop|BlendMode::Source){
            let Some(mut p)=Pixmap::new(w,h) else{return};
            if let Some(q)=src.paint(s.alpha,BlendMode::SourceOver,0.,0.){p.fill_path(shape,&q,rule,Transform::identity(),None)}
            self.pix.draw_pixmap(0,0,p.as_ref(),&PixmapPaint{blend_mode:s.blend,..Default::default()},Transform::identity(),clip);return
        }
        if let Some(q)=src.paint(s.alpha,s.blend,0.,0.){self.pix.fill_path(shape,&q,rule,Transform::identity(),clip)}
    }
    fn clear(&mut self,a:&[f64]){
        self.dirty=true;let m=self.s.m;
        if m.is_scale_translate()&&self.s.clip.is_none(){
            let (p,q)=(self.to(a[0],a[1]),self.to(a[0]+a[2],a[1]+a[3]));let (x0,x1,y0,y1)=(p.x.min(q.x),p.x.max(q.x),p.y.min(q.y),p.y.max(q.y));
            if [x0,x1,y0,y1].iter().all(|v|(v-v.round()).abs()<1e-3)||(x0<=0.&&y0<=0.&&x1>=self.pix.width() as f32&&y1>=self.pix.height() as f32){
                let w=self.pix.width() as usize;let (x0,x1)=((x0.round().max(0.) as usize).min(w),(x1.round().max(0.) as usize).min(w));let hh=self.pix.height() as usize;
                let d=self.pix.data_mut();for y in (y0.round().max(0.) as usize).min(hh)..(y1.round().max(0.) as usize).min(hh){d[(y*w+x0)*4..(y*w+x1)*4].fill(0)}return
            }
        }
        if let Some(p)=self.quad(a[0],a[1],a[2],a[3]){self.pix.fill_path(&p,&Paint{blend_mode:BlendMode::Clear,..Default::default()},FillRule::Winding,Transform::identity(),self.s.clip.as_deref())}
    }
    fn done(&self)->Option<Path>{self.path.clone().finish()}
    pub fn op(&mut self,op:u32,a:&[f64]){
        if op!=7&&op!=31&&a.iter().any(|v|!v.is_finite()){return}
        let rule=|v:f64|if v!=0.{FillRule::EvenOdd}else{FillRule::Winding};
        match op{
            0=>{self.saved.push(self.s.clone())}
            1=>{if let Some(s)=self.saved.pop(){self.s=s}}
            2=>{self.s.m=self.s.m.pre_scale(a[0] as f32,a[1] as f32)}
            3=>{self.s.m=self.s.m.pre_rotate((a[0] as f32).to_degrees())}
            4=>{self.s.m=self.s.m.pre_translate(a[0] as f32,a[1] as f32)}
            5=>{self.s.m=self.s.m.pre_concat(t(a))}
            6=>{self.s.m=t(a)}
            7=>{self.path=PathBuilder::new();self.open=false}
            8=>self.close(),
            9=>self.go(a[0],a[1]),
            10=>self.line(a[0],a[1]),
            11=>{self.ready(a[0],a[1]);let (p,q)=(self.to(a[0],a[1]),self.to(a[2],a[3]));self.path.quad_to(p.x,p.y,q.x,q.y);self.cur=q}
            12=>self.cubic([a[0],a[1],a[2],a[3],a[4],a[5]]),
            13=>self.ellipse(a[0],a[1],a[2],a[2],0.,a[3],a[4],a[5]!=0.),
            14=>self.ellipse(a[0],a[1],a[2],a[3],a[4],a[5],a[6],a[7]!=0.),
            15=>self.arc_to(a),
            16=>{let (x,y,w,h)=(a[0],a[1],a[2],a[3]);self.go(x,y);self.line(x+w,y);self.line(x+w,y+h);self.line(x,y+h);self.close()}
            17=>self.round(a),
            18=>{if let Some(p)=self.done(){let ink=self.s.fill.clone();let m=self.s.m;self.put(&p,rule(a[0]),&Src::Ink(&ink,m))}}
            19=>{if let Some(p)=self.done().and_then(|p|self.outline(&p)){let ink=self.s.stroke.clone();let m=self.s.m;self.put(&p,FillRule::Winding,&Src::Ink(&ink,m))}}
            20=>{
                let (w,h)=(self.pix.width(),self.pix.height());let p=self.done();
                let m=match (&self.s.clip,p){(_,None)=>Mask::new(w,h).unwrap(),(Some(c),Some(p))=>{let mut m=(**c).clone();m.intersect_path(&p,rule(a[0]),true,Transform::identity());m}(None,Some(p))=>{let mut m=Mask::new(w,h).unwrap();m.fill_path(&p,rule(a[0]),true,Transform::identity());m}};
                self.s.clip=Some(Arc::new(m))
            }
            21=>{if let Some(p)=self.quad(a[0],a[1],a[2],a[3]){let ink=self.s.fill.clone();let m=self.s.m;self.put(&p,FillRule::Winding,&Src::Ink(&ink,m))}}
            22=>{if let Some(p)=self.quad(a[0],a[1],a[2],a[3]).and_then(|p|self.outline(&p)){let ink=self.s.stroke.clone();let m=self.s.m;self.put(&p,FillRule::Winding,&Src::Ink(&ink,m))}}
            23=>self.clear(a),
            24=>self.s.alpha=a[0].clamp(0.,1.) as f32,
            25=>if a[0]>0.{self.s.width=a[0] as f32},
            26=>self.s.cap=[LineCap::Butt,LineCap::Round,LineCap::Square][a[0] as usize%3],
            27=>self.s.join=[LineJoin::Miter,LineJoin::Round,LineJoin::Bevel][a[0] as usize%3],
            28=>self.s.miter=a[0] as f32,
            29=>self.s.dash=a.iter().map(|v|v.max(0.) as f32).collect(),
            30=>self.s.dash_at=a[0] as f32,
            31=>{}
            32=>self.s.blur=a[0].max(0.) as f32,
            33=>self.s.off.0=a[0] as f32,
            34=>self.s.off.1=a[0] as f32,
            35=>self.s.smooth=a[0]!=0.,
            36=>self.s.align=a[0] as u8,
            37=>self.s.base=a[0] as u8,
            38=>self.s.space=a[0] as f32,
            39=>self.s.filter=a[0].max(0.) as f32,
            40=>{const B:[BlendMode;26]=[BlendMode::SourceOver,BlendMode::SourceIn,BlendMode::SourceOut,BlendMode::SourceAtop,BlendMode::DestinationOver,BlendMode::DestinationIn,BlendMode::DestinationOut,BlendMode::DestinationAtop,BlendMode::Plus,BlendMode::Source,BlendMode::Xor,BlendMode::Multiply,BlendMode::Screen,BlendMode::Overlay,BlendMode::Darken,BlendMode::Lighten,BlendMode::ColorDodge,BlendMode::ColorBurn,BlendMode::HardLight,BlendMode::SoftLight,BlendMode::Difference,BlendMode::Exclusion,BlendMode::Hue,BlendMode::Saturation,BlendMode::Color,BlendMode::Luminosity];self.s.blend=B[a[0] as usize%26]}
            _=>{}
        }
    }
    pub fn style(&mut self,which:u32,s:&str)->bool{
        match which{
            0|1|2=>{let Some(c)=color(s) else{return false};match which{0=>self.s.fill=Ink::Flat(c),1=>self.s.stroke=Ink::Flat(c),_=>self.s.shadow=c}true}
            3=>{let f=FACES.with_borrow_mut(|m|{if m.len()>2000{m.clear()}m.entry(s.to_string()).or_insert_with(||face(s).map(Rc::new)).clone()});if let Some(f)=f{self.s.font=f;true}else{false}}
            4=>{let Ok(p)=kurbo::BezPath::from_svg(s) else{return false};for e in p.elements(){match *e{PathEl::MoveTo(p)=>self.go(p.x,p.y),PathEl::LineTo(p)=>self.line(p.x,p.y),PathEl::QuadTo(a,b)=>self.op(11,&[a.x,a.y,b.x,b.y]),PathEl::CurveTo(a,b,c)=>self.cubic([a.x,a.y,b.x,b.y,c.x,c.y]),PathEl::ClosePath=>self.close()}}true}
            _=>false
        }
    }
    pub fn ink(&mut self,stroke:bool,r:Rc<RefCell<Ramp>>){if stroke{self.s.stroke=Ink::Blend(r)}else{self.s.fill=Ink::Blend(r)}}
    /// width, ascent and descent of the font, then left, top, right and bottom of the ink
    pub fn measure(&self,s:&str)->[f32;7]{let w=word(&self.s.font,s,self.s.space);let b=w.path.as_ref().map(|p|p.compute_tight_bounds().unwrap_or(p.bounds()));let b=b.map_or([0.;4],|b|[b.left(),b.top(),b.right(),b.bottom()]);let x=self.shift(w.width);[w.width,w.up,w.down,b[0]+x,b[1],b[2]+x,b[3]]}
    fn shift(&self,w:f32)->f32{match self.s.align{2=>-w/2.,3|4=>-w,_=>0.}}
    pub fn text(&mut self,stroke:bool,s:&str,x:f64,y:f64,max:f64){
        if !(x.is_finite()&&y.is_finite()){return}
        let w=word(&self.s.font,s,self.s.space);let Some(p)=w.path.clone() else{return};
        let k=if max>0.&&w.width as f64>max{(max/w.width as f64) as f32}else{1.};
        let dy=match self.s.base{1=>w.up,2=>(w.up-w.down)/2.,3=>-w.down,4=>w.up*0.8,_=>0.};
        let Some(p)=p.transform(Transform::from_row(k,0.,0.,1.,x as f32+self.shift(w.width*k),y as f32+dy)) else{return};
        let Some(d)=(if stroke{self.outline_user(&p)}else{p.transform(self.s.m)}) else{return};
        let ink=if stroke{self.s.stroke.clone()}else{self.s.fill.clone()};let m=self.s.m;self.put(&d,FillRule::Winding,&Src::Ink(&ink,m))
    }
    pub fn image(&mut self,src:&Pixmap,a:&[f64]){
        if a.iter().any(|v|!v.is_finite())||a[2]==0.||a[3]==0.{return}
        let Some(q)=self.quad(a[4],a[5],a[6],a[7]) else{return};
        let (mut kx,mut ky)=((a[6]/a[2]) as f32,(a[7]/a[3]) as f32);let (mut sx,mut sy)=(a[0] as f32,a[1] as f32);
        let (gx,gy)=self.s.m.get_scale();let (mut px,mut py)=((kx*gx).abs(),(ky*gy).abs());let mut small:Option<Pixmap>=None;
        // Shrinks by halves first, so that small pictures of big ones do not shimmer
        while self.s.smooth&&px<0.5&&py<0.5&&small.as_ref().unwrap_or(src).width()>1&&small.as_ref().unwrap_or(src).height()>1{let n=halve(small.as_ref().unwrap_or(src));small=Some(n);kx*=2.;ky*=2.;px*=2.;py*=2.;sx/=2.;sy/=2.}
        let m=self.s.m.pre_concat(Transform::from_row(kx,0.,0.,ky,a[4] as f32-sx*kx,a[5] as f32-sy*ky));let smooth=self.s.smooth;
        self.put(&q,FillRule::Winding,&Src::Pic(small.as_ref().unwrap_or(src),m,smooth))
    }
    pub fn read(&self,x:i32,y:i32,w:u32,h:u32,out:&mut [u8]){
        let (pw,ph)=(self.pix.width() as i32,self.pix.height() as i32);let d=self.pix.data();out.fill(0);
        for r in 0..h as i32{let sy=y+r;if sy<0||sy>=ph{continue}let a=(-x).max(0);let b=(pw-x).min(w as i32);if b<=a{continue}
            let s=&d[((sy*pw+x+a) as usize*4)..((sy*pw+x+b) as usize*4)];let o=&mut out[(r as usize*w as usize+a as usize)*4..(r as usize*w as usize+b as usize)*4];
            for (q,p) in o.chunks_exact_mut(4).zip(s.chunks_exact(4)){match p[3]{255=>q.copy_from_slice(p),0=>{},a=>{let a=a as u32;for c in 0..3{q[c]=((p[c] as u32*255+a/2)/a).min(255) as u8}q[3]=a as u8}}}}
    }
    pub fn write(&mut self,src:&[u8],sw:u32,x:i32,y:i32,[dx,dy,dw,dh]:[i32;4]){
        self.dirty=true;let (pw,ph)=(self.pix.width() as i32,self.pix.height() as i32);let d=self.pix.data_mut();
        for r in dy..dy+dh{let ty=y+r;if ty<0||ty>=ph{continue}let a=dx.max(-x);let b=(dx+dw).min(pw-x);if b<=a{continue}
            let s=&src[(r as usize*sw as usize+a as usize)*4..(r as usize*sw as usize+b as usize)*4];let o=&mut d[((ty*pw+x+a) as usize*4)..((ty*pw+x+b) as usize*4)];
            for (q,p) in o.chunks_exact_mut(4).zip(s.chunks_exact(4)){if p[3]==255{q.copy_from_slice(p)}else{let a=p[3] as u32;for c in 0..3{q[c]=((p[c] as u32*a+127)/255) as u8}q[3]=p[3]}}}
    }
}
