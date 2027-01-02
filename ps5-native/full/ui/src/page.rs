//! The page over the game: menus, dials and messages. The script keeps its own tree and sends the changes here. Layout runs on one thread and
//! drawing on another, so the game only waits when it asks where something is.
use crate::{canvas::Canvas,fonts};
use anyrender::{ImageRenderer,PaintScene,Scene,RenderContext};
use anyrender_vello_cpu::VelloCpuImageRenderer;
use blitz_dom::{Attribute,BaseDocument,DocumentConfig,LocalName,NodeId,QualName,Widget,ns,node::ComputedStyles};
use blitz_html::HtmlDocument;
use blitz_traits::{net::*,shell::*,time::Timestamp};
use peniko::{Blob,ImageAlphaType,ImageBrush,ImageData,ImageFormat,ImageSampler,kurbo::Affine};
use std::{collections::{BTreeMap,HashMap},sync::{Arc,Mutex,atomic::{AtomicBool,AtomicU32,Ordering::*},mpsc::*},time::Duration};
type Shared=Arc<Mutex<Option<ImageData>>>;
struct Drawn(Shared);
impl Widget for Drawn{fn paint(&mut self,_:&mut dyn RenderContext,_:&ComputedStyles,w:u32,h:u32,_:f64)->Scene{
    let mut s=Scene::new();if let Some(i)=&*self.0.lock().unwrap(){
        s.draw_image(ImageBrush{image:i,sampler:ImageSampler::default()},Affine::scale_non_uniform(w as f64/i.width as f64,h as f64/i.height as f64))}s}}
struct Files(String);
impl NetProvider for Files{fn fetch(&self,_:usize,q:Request,h:Box<dyn NetHandler>){
    let p=q.url.path().trim_start_matches('/').to_string();
    if q.url.scheme()=="data"{if let Some(b)=data_url(q.url.as_str()){return h.bytes(q.url.to_string(),b.into())}}
    else if !p.contains("..")&&let Ok(b)=std::fs::read(format!("{}/{p}",self.0)){return h.bytes(q.url.to_string(),b.into())}
    println!("page: missing {}",&q.url.as_str()[..q.url.as_str().len().min(120)]);h.error(q.url.to_string(),"missing".into())
}}
fn data_url(s:&str)->Option<Vec<u8>>{
    let (head,body)=s.strip_prefix("data:")?.split_once(',')?;let body=body.split('#').next()?;let mut raw=Vec::new();let b=body.as_bytes();let mut i=0;
    while i<b.len(){if b[i]==b'%'&&i+2<b.len()&&let Ok(v)=u8::from_str_radix(&body[i+1..i+3],16){raw.push(v);i+=3}else{raw.push(b[i]);i+=1}}
    if !head.ends_with("base64"){return Some(raw)}
    let (mut out,mut acc,mut n)=(Vec::new(),0u32,0);for c in raw{let v=match c{b'A'..=b'Z'=>c-b'A',b'a'..=b'z'=>c-b'a'+26,b'0'..=b'9'=>c-b'0'+52,b'+'|b'-'=>62,b'/'|b'_'=>63,_=>continue};acc=acc<<6|v as u32;n+=6;if n>=8{n-=8;out.push((acc>>n) as u8)}}Some(out)
}
enum Ask{Ops(String),Canvas(u32,ImageData),Frame(f64),Box(u32,Sender<[f64;14]>),Style(u32,String,Sender<String>),At(f64,f64,Sender<u32>),Size(u32,u32)}
struct Page{tell:Sender<Ask>,busy:Arc<AtomicBool>}
/// Page 0 is the game's own. The others lie inside it, each drawn into one of its elements
static PAGES:Mutex<BTreeMap<u32,Page>>=Mutex::new(BTreeMap::new());
static READY:Mutex<Option<Picture>>=Mutex::new(None);static SPARE:Mutex<Vec<Vec<u8>>>=Mutex::new(vec![]);
/// Times of the last layout and the last drawing in microseconds
pub static SPENT:[AtomicU32;2]=[AtomicU32::new(0),AtomicU32::new(0)];
struct Tree{doc:HtmlDocument,ids:HashMap<u32,NodeId>,back:HashMap<NodeId,u32>,pics:HashMap<u32,Shared>,dirty:bool,clean:bool,now:f64,root:[NodeId;3]}
fn name(s:&str)->QualName{
    match s{"xlink:href"=>QualName::new(None,ns!(xlink),LocalName::from("href")),_=>QualName::new(None,ns!(),LocalName::from(s))}
}
impl Tree{
    /// Fields end with \x01 and changes with \x02
    fn ops(&mut self,s:&str){
        let Tree{doc,ids,back,pics,root,..}=self;let mut m=doc.mutate();
        let find=|ids:&HashMap<u32,NodeId>,s:&str|->Option<NodeId>{let n:u32=s.parse().ok()?;if n<4{return root.get(n as usize-1).copied()}ids.get(&n).copied()};
        for line in s.split('\x02'){
            let mut f=line.split('\x01');let (Some(op),Some(id))=(f.next(),f.next()) else{continue};let a=f.next().unwrap_or("");let b=f.next().unwrap_or("");
            if op=="E"||op=="T"{
                let node=if op=="T"{m.create_text_node(a)}else{
                    let attrs=Vec::from_iter(f.collect::<Vec<_>>().chunks_exact(2).map(|p|Attribute{name:name(p[0]),value:p[1].into()}));
                    m.create_element(QualName::new(None,if b=="1"{ns!(svg)}else{ns!(html)},LocalName::from(a)),attrs)};
                let n:u32=id.parse().unwrap();ids.insert(n,node);back.insert(node,n);
                if (a=="canvas"||a=="iframe")&&op=="E"{let p:Shared=Default::default();pics.insert(n,p.clone());m.set_custom_widget(node,Box::new(Drawn(p)))}
                continue
            }
            let Some(n)=find(ids,id) else{continue};
            match op{
                "A"=>m.set_attribute(n,name(a),b),
                "R"=>m.clear_attribute(n,name(a)),
                "S"=>if b.is_empty(){m.remove_style_property(n,a)}else{m.set_style_property(n,a,b)},
                "X"=>m.set_node_text(n,a),
                "I"=>{let Some(p)=find(ids,a) else{continue};match find(ids,b){Some(b)=>m.insert_nodes_before(b,&[n]),None=>m.append_children(p,&[n])}}
                "D"=>{drop(m);m=doc.mutate();m.remove_and_drop_node(n);for v in id.split(',').chain(a.split(',')){if let Ok(v)=v.parse::<u32>(){if let Some(n)=ids.remove(&v){back.remove(&n);}pics.remove(&v);}}}
                "F"=>{drop(m);doc.set_focus_to(n);m=doc.mutate()}
                "B"=>{drop(m);doc.clear_focus();m=doc.mutate()}
                "P"=>{drop(m);if let (Ok(x),Ok(y))=(a.parse::<f64>(),b.parse::<f64>()){let o=doc.get_node(n).filter(|n|n.element_data().is_some()).map_or(blitz_dom::Point{x:0.,y:0.},|n|*n.scroll_offset());doc.scroll_node_by(n,o.x-x,o.y-y)}m=doc.mutate()}
                _=>println!("page: op {op}")
            }
        }
        drop(m);self.dirty=true;self.clean=false
    }
    fn lay(&mut self){if !self.clean{let t=std::time::Instant::now();self.doc.resolve_frame(Timestamp::from_duration(Duration::from_secs_f64(self.now/1000.)));SPENT[0].store(t.elapsed().as_micros() as u32,Relaxed);self.clean=true}}
    fn node(&self,id:u32)->Option<NodeId>{if id>0&&id<4{Some(self.root[id as usize-1])}else{self.ids.get(&id).copied()}}
    fn boxes(&mut self,id:u32)->[f64;14]{
        self.lay();let mut o=[0.;14];let Some(n)=self.node(id) else{return o};let d:&BaseDocument=&self.doc;let Some(e)=d.get_node(n) else{return o};if !e.has_boxes(){return o}
        // Inside something hidden there is nothing to measure, but the last layout is still on the node
        let mut up=e.parent;while let Some(p)=up.and_then(|p|d.get_node(p)){if p.display_style().is_some_and(|v|v.is_none()){return o}up=p.parent}
        if let Some(r)=d.get_client_bounding_rect(n){o[..4].copy_from_slice(&[r.x,r.y,r.width,r.height])}
        if let Some(r)=d.offset_rect(n){o[4..8].copy_from_slice(&[r.x.round(),r.y.round(),r.width.round(),r.height.round()])}
        o[8..12].copy_from_slice(&[e.client_width() as f64,e.client_height() as f64,e.scroll_width() as f64,e.scroll_height() as f64].map(f64::round));let s=e.scroll_offset();o[12]=s.x;o[13]=s.y;o
    }
}
fn run(page:u32,into:u32,css:String,files:String,url:String,w:u32,h:u32,rx:Receiver<Ask>,busy:Arc<AtomicBool>){
    let html="<!doctype html><html lang=\"en\"><head></head><body></body></html>";
    let doc=HtmlDocument::from_html(html,DocumentConfig{viewport:Some(view(w,h)),base_url:Some(format!("http://county.local/{url}")),net_provider:Some(Arc::new(Files(files))),font_ctx:Some(fonts::finish(false)),..Default::default()});
    let html=doc.root_element().id;let head=doc.find_head_node().unwrap().id;let body=doc.find_body_node().unwrap().id;
    let mut t=Tree{doc,ids:HashMap::new(),back:HashMap::new(),pics:HashMap::new(),dirty:true,clean:false,now:0.,root:[html,head,body]};
    {let mut m=t.doc.mutate();let s=m.create_element(QualName::new(None,ns!(html),LocalName::from("style")),vec![]);let x=m.create_text_node(&css);m.append_children(s,&[x]);m.append_children(head,&[s]);}
    let (mut w,mut h)=(w,h);let (draw,jobs)=channel::<(Scene,u32,u32)>();let drawing=Arc::new(AtomicBool::new(false));let drawn=drawing.clone();
    std::thread::Builder::new().name("page draw".into()).stack_size(4<<20).spawn(move||{
        let mut size=(0,0);let mut cpu:Option<VelloCpuImageRenderer>=None;let mut last:Vec<u8>=vec![];
        for (scene,w,h) in jobs{
            let t=std::time::Instant::now();if size!=(w,h){size=(w,h);cpu=Some(VelloCpuImageRenderer::new(w,h))}let c=cpu.as_mut().unwrap();
            let mut buf=SPARE.lock().unwrap().pop().unwrap_or_default();buf.clear();buf.resize((w*h*4) as usize,0);
            c.reset();c.render(|s|s.append_scene(scene,Affine::IDENTITY),&mut buf);
            if page>0{
                if buf!=last{last.clone_from(&buf);tell(0,Ask::Canvas(into,ImageData{data:Blob::new(Arc::new(buf)),format:ImageFormat::Rgba8,alpha_type:ImageAlphaType::AlphaPremultiplied,width:w,height:h}))}
                drawn.store(false,Release);continue
            }
            SPENT[1].store(t.elapsed().as_micros() as u32,Relaxed);
            // Only the rows that changed go to the graphics card
            let line=w as usize*4*BAND;if last.len()!=buf.len(){last.clear();last.resize(buf.len(),1)}
            let mut new:Vec<bool>=buf.chunks(line).zip(last.chunks_mut(line)).map(|(a,b)|{let d=a!=&*b;if d{b.copy_from_slice(a)}d}).collect();
            let mut ready=READY.lock().unwrap();
            if let Some(old)=ready.take(){if (old.0,old.1)==(w,h){for (a,b) in new.iter_mut().zip(&old.3){*a|=*b}}SPARE.lock().unwrap().push(old.2)}
            if new.contains(&true){*ready=Some((w,h,buf,new))}else{SPARE.lock().unwrap().push(buf)}drop(ready);
            drawn.store(false,Release)
        }
    }).unwrap();
    let mut n=0u32;
    for ask in rx{match ask{
        Ask::Ops(s)=>t.ops(&s),
        Ask::Canvas(id,p)=>{if let Some(c)=t.pics.get(&id){*c.lock().unwrap()=Some(p);t.dirty=true}}
        Ask::Size(a,b)=>{w=a;h=b;t.doc.set_viewport(view(w,h));t.dirty=true;t.clean=false}
        Ask::Frame(now)=>{
            t.now=now;let live=t.doc.is_animating();if live{t.clean=false}
            t.lay();
            if (t.dirty||live)&&!drawing.swap(true,AcqRel){t.dirty=false;let mut s=Scene::new();let (w,h)=dots(w,h);blitz_paint::paint_scene(&mut s,&mut t.doc,scale() as f64,w,h,0,0);let _=draw.send((s,w,h));}
            n+=1;if n%40==0&&std::env::var_os("PAGE").is_some(){let _=std::fs::write("page.html",t.doc.root_element().outer_html());println!("page: critical {} boxes {:?}",t.doc.has_pending_critical_resources(),t.boxes(3))}
            busy.store(false,Release)
        }
        Ask::Box(id,r)=>{let _=r.send(t.boxes(id));}
        Ask::Style(id,p,r)=>{t.lay();let _=r.send(t.node(id).map(|n|t.doc.resolved_style_value(n,&p)).unwrap_or_default());}
        Ask::At(x,y,r)=>{t.lay();let mut n=t.doc.element_from_point(x as f32,y as f32);let mut id=0;while let Some(k)=n{if let Some(v)=t.back.get(&k){id=*v;break}if let Some(i)=t.root.iter().position(|r|*r==k){id=i as u32+1;break}n=t.doc.get_node(k).and_then(|n|n.parent)}let _=r.send(id);}
    }}
}
// A second start, after the game has reloaded its page, drops the old page and its threads
pub fn start(page:u32,into:u32,css:String,files:String,url:String,w:u32,h:u32){
    let (tell,rx)=channel();let busy=Arc::new(AtomicBool::new(false));let mut all=PAGES.lock().unwrap();
    if page==0{all.clear();*READY.lock().unwrap()=None}
    all.insert(page,Page{tell,busy:busy.clone()});
    std::thread::Builder::new().name("page".into()).stack_size(8<<20).spawn(move||run(page,into,css,files,url,w,h,rx,busy)).unwrap();
}
pub fn stop(page:u32){PAGES.lock().unwrap().remove(&page);}
fn tell(page:u32,a:Ask){if let Some(p)=PAGES.lock().unwrap().get(&page){let _=p.tell.send(a);}}
pub fn ops(page:u32,s:String){tell(page,Ask::Ops(s))}
const BAND:usize=16;
/// Width, height, pixels and which bands of sixteen rows are new
pub type Picture=(u32,u32,Vec<u8>,Vec<bool>);
static SCALE:AtomicU32=AtomicU32::new(0);
fn scale()->f32{match SCALE.load(Relaxed){0=>1.,v=>f32::from_bits(v)}}
/// Dots for every pixel of the page's own measure, set before the page starts
pub fn set_scale(v:f32){SCALE.store(v.to_bits(),Relaxed)}
fn dots(w:u32,h:u32)->(u32,u32){((w as f32*scale()).round() as u32,(h as f32*scale()).round() as u32)}
fn view(w:u32,h:u32)->Viewport{let (a,b)=dots(w,h);Viewport::new(a,b,scale(),ColorScheme::Dark)}
/// The rows of each run of new bands
pub fn runs(p:&Picture,mut f:impl FnMut(u32,u32)){let mut i=0;while i<p.3.len(){if !p.3[i]{i+=1;continue}let a=i;while i<p.3.len()&&p.3[i]{i+=1}f((a*BAND) as u32,((i*BAND) as u32).min(p.1))}}
pub fn size(page:u32,w:u32,h:u32){tell(page,Ask::Size(w,h))}
pub fn canvas(page:u32,id:u32,c:&mut Canvas){if c.dirty{c.dirty=false;tell(page,Ask::Canvas(id,ImageData{data:Blob::new(Arc::new(c.pix.data().to_vec())),format:ImageFormat::Rgba8,alpha_type:ImageAlphaType::AlphaPremultiplied,width:c.pix.width(),height:c.pix.height()}))}}
/// Starts the next picture of the page unless the last one is still being laid out
pub fn frame(page:u32,now:f64){if let Some(p)=PAGES.lock().unwrap().get(&page)&&!p.busy.swap(true,AcqRel){let _=p.tell.send(Ask::Frame(now));}}
fn ask<T:Default>(page:u32,f:impl FnOnce(Sender<T>)->Ask)->T{let (a,b)=channel();tell(page,f(a));b.recv().unwrap_or_default()}
pub fn boxes(page:u32,id:u32)->[f64;14]{ask(page,|r|Ask::Box(id,r))}
pub fn style(page:u32,id:u32,p:String)->String{ask(page,|r|Ask::Style(id,p,r))}
pub fn at(page:u32,x:f64,y:f64)->u32{ask(page,|r|Ask::At(x,y,r))}
/// Hands over a finished picture, premultiplied, if there is a new one
pub fn take()->Option<Picture>{READY.lock().unwrap().take()}
pub fn give(v:Vec<u8>){SPARE.lock().unwrap().push(v)}
