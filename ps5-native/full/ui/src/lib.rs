//! Browser services that the game needs besides WebGL: pictures, fonts, 2D canvases and the page itself.
use std::{cell::RefCell,rc::Rc,slice};
mod canvas;
mod fonts;
mod page;
use canvas::{Canvas,Ramp};
unsafe fn bytes<'a>(p:*const u8,n:usize)->&'a [u8]{if n==0{&[]}else{unsafe{slice::from_raw_parts(p,n)}}}
unsafe fn text<'a>(p:*const u8,n:usize)->std::borrow::Cow<'a,str>{String::from_utf8_lossy(unsafe{bytes(p,n)})}
/// Decodes PNG, JPEG or WebP to tight RGBA8. Free the result with ui_free.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn ui_image(p:*const u8,n:usize,w:*mut u32,h:*mut u32)->*mut u8{
    let Ok(img)=image::load_from_memory(unsafe{bytes(p,n)}) else{return std::ptr::null_mut()};
    let img=img.into_rgba8();
    unsafe{*w=img.width();*h=img.height();}
    Box::into_raw(img.into_raw().into_boxed_slice()) as *mut u8
}
/// Packs RGBA8 as PNG. Free the result with ui_free.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn ui_png(p:*const u8,w:u32,h:u32,n:*mut usize)->*mut u8{
    use image::ImageEncoder;let mut out=Vec::new();let e=image::codecs::png::PngEncoder::new_with_quality(&mut out,image::codecs::png::CompressionType::Fast,image::codecs::png::FilterType::Adaptive);
    if e.write_image(unsafe{bytes(p,w as usize*h as usize*4)},w,h,image::ExtendedColorType::Rgba8).is_err(){return std::ptr::null_mut()}
    unsafe{*n=out.len();}Box::into_raw(out.into_boxed_slice()) as *mut u8
}
#[unsafe(no_mangle)]
pub unsafe extern "C" fn ui_free(p:*mut u8,n:usize){unsafe{drop(Box::from_raw(std::ptr::slice_from_raw_parts_mut(p,n)))}}
#[unsafe(no_mangle)]
pub unsafe extern "C" fn ui_font(name:*const u8,n:usize,weight:f64,italic:bool,data:*const u8,len:usize){unsafe{fonts::add(&text(name,n),weight as f32,italic,bytes(data,len))}}
#[unsafe(no_mangle)]
pub extern "C" fn cv_new(w:u32,h:u32)->*mut Canvas{Box::into_raw(Box::new(Canvas::new(w,h)))}
#[unsafe(no_mangle)]
pub unsafe extern "C" fn cv_free(c:*mut Canvas){unsafe{drop(Box::from_raw(c))}}
#[unsafe(no_mangle)]
pub unsafe extern "C" fn cv_op(c:&mut Canvas,op:u32,a:*const f64,n:usize){c.op(op,unsafe{if n==0{&[]}else{slice::from_raw_parts(a,n)}})}
#[unsafe(no_mangle)]
pub unsafe extern "C" fn cv_style(c:&mut Canvas,k:u32,s:*const u8,n:usize)->bool{c.style(k,&unsafe{text(s,n)})}
#[unsafe(no_mangle)]
pub unsafe extern "C" fn cv_text(c:&mut Canvas,stroke:bool,s:*const u8,n:usize,x:f64,y:f64,max:f64){c.text(stroke,&unsafe{text(s,n)},x,y,max)}
#[unsafe(no_mangle)]
pub unsafe extern "C" fn cv_measure(c:&Canvas,s:*const u8,n:usize,out:&mut [f32;7]){*out=c.measure(&unsafe{text(s,n)})}
#[unsafe(no_mangle)]
pub unsafe extern "C" fn cv_image(c:*mut Canvas,src:*mut Canvas,a:&[f64;8]){unsafe{if std::ptr::eq(c,src){let p=(*src).pix.clone();(*c).image(&p,a)}else{(*c).image(&(*src).pix,a)}}}
#[unsafe(no_mangle)]
pub unsafe extern "C" fn cv_read(c:&Canvas,x:i32,y:i32,w:u32,h:u32,out:*mut u8){c.read(x,y,w,h,unsafe{slice::from_raw_parts_mut(out,w as usize*h as usize*4)})}
#[unsafe(no_mangle)]
pub unsafe extern "C" fn cv_write(c:&mut Canvas,s:*const u8,w:u32,h:u32,x:i32,y:i32,part:&[i32;4]){c.write(unsafe{bytes(s,w as usize*h as usize*4)},w,x,y,*part)}
/// A gradient is an Rc, so that its stops can still change after it was given to a canvas
#[unsafe(no_mangle)]
pub extern "C" fn cv_ramp(kind:u32,a:&[f64;6])->*const RefCell<Ramp>{Rc::into_raw(Rc::new(RefCell::new(Ramp{at:a.map(|v|v as f32),radial:kind==1,conic:kind==2,stops:vec![]})))}
#[unsafe(no_mangle)]
pub unsafe extern "C" fn cv_stop(r:*const RefCell<Ramp>,at:f64,s:*const u8,n:usize){unsafe{if let Some(c)=canvas::color(&text(s,n)){(*r).borrow_mut().stops.push((at.clamp(0.,1.) as f32,c))}}}
#[unsafe(no_mangle)]
pub unsafe extern "C" fn cv_ink(c:&mut Canvas,stroke:bool,r:*const RefCell<Ramp>){unsafe{Rc::increment_strong_count(r);c.ink(stroke,Rc::from_raw(r))}}
#[unsafe(no_mangle)]
pub unsafe extern "C" fn cv_ramp_free(r:*const RefCell<Ramp>){unsafe{drop(Rc::from_raw(r))}}
#[unsafe(no_mangle)]
pub unsafe extern "C" fn page_start(page:u32,into:u32,css:*const u8,n:usize,files:*const u8,k:usize,url:*const u8,u:usize,w:u32,h:u32){unsafe{page::start(page,into,text(css,n).into(),text(files,k).into(),text(url,u).into(),w,h)}}
#[unsafe(no_mangle)]
pub extern "C" fn page_stop(page:u32){page::stop(page)}
#[unsafe(no_mangle)]
pub unsafe extern "C" fn page_ops(page:u32,s:*const u8,n:usize){page::ops(page,unsafe{text(s,n)}.into())}
#[unsafe(no_mangle)]
pub extern "C" fn page_size(page:u32,w:u32,h:u32){page::size(page,w,h)}
#[unsafe(no_mangle)]
pub extern "C" fn page_canvas(page:u32,id:u32,c:&mut Canvas){page::canvas(page,id,c)}
#[unsafe(no_mangle)]
pub extern "C" fn page_frame(page:u32,now:f64){page::frame(page,now)}
#[unsafe(no_mangle)]
pub extern "C" fn page_box(page:u32,id:u32,out:&mut [f64;14]){*out=page::boxes(page,id)}
#[unsafe(no_mangle)]
pub extern "C" fn page_at(page:u32,x:f64,y:f64)->u32{page::at(page,x,y)}
/// Writes the value to out and returns its length
#[unsafe(no_mangle)]
pub unsafe extern "C" fn page_style(page:u32,id:u32,s:*const u8,n:usize,out:*mut u8,cap:usize)->usize{unsafe{let v=page::style(page,id,text(s,n).into());let k=v.len().min(cap);std::ptr::copy_nonoverlapping(v.as_ptr(),out,k);k}}
/// Calls back with a new picture of the page, if there is one
#[unsafe(no_mangle)]
pub extern "C" fn page_take(go:extern "C" fn(*const u8,u32,u32,u32,u32)){if let Some(p)=page::take(){page::runs(&p,|a,b|go(p.2.as_ptr(),p.0,p.1,a,b));page::give(p.2)}}
#[unsafe(no_mangle)]
pub extern "C" fn page_scale(v:f32){page::set_scale(v)}
#[unsafe(no_mangle)]
pub extern "C" fn page_spent(k:usize)->u32{page::SPENT[k&1].load(std::sync::atomic::Ordering::Relaxed)}
/// Unpacks a whole Vorbis file to interleaved 16-bit samples
#[unsafe(no_mangle)]
pub extern "C" fn ui_vorbis(p:*const u8,n:usize,frames:&mut u32,channels:&mut u32,rate:&mut u32)->*mut i16{
    let d=unsafe{std::slice::from_raw_parts(p,n)};let Ok(mut r)=lewton::inside_ogg::OggStreamReader::new(std::io::Cursor::new(d)) else{return std::ptr::null_mut()};
    let mut v=Vec::new();while let Ok(Some(s))=r.read_dec_packet_itl(){v.extend(s)}
    let c=r.ident_hdr.audio_channels as usize;if c==0||v.is_empty(){return std::ptr::null_mut()}let k=v.len()/c;v.truncate(k*c);*frames=k as u32;*channels=c as u32;*rate=r.ident_hdr.audio_sample_rate;Box::into_raw(v.into_boxed_slice()) as *mut i16
}
#[unsafe(no_mangle)]
pub extern "C" fn ui_vorbis_free(p:*mut i16,n:usize){drop(unsafe{Box::from_raw(std::ptr::slice_from_raw_parts_mut(p,n))})}
