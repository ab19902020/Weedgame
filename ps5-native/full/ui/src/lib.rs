//! Browser services that the game needs besides WebGL: pictures for now.
use std::slice;
/// Decodes PNG, JPEG or WebP to tight RGBA8. Free the result with ui_free.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn ui_image(p:*const u8,n:usize,w:*mut u32,h:*mut u32)->*mut u8{
    let Ok(img)=image::load_from_memory(unsafe{slice::from_raw_parts(p,n)}) else{return std::ptr::null_mut()};
    let img=img.into_rgba8();
    unsafe{*w=img.width();*h=img.height();}
    Box::into_raw(img.into_raw().into_boxed_slice()) as *mut u8
}
#[unsafe(no_mangle)]
pub unsafe extern "C" fn ui_free(p:*mut u8,n:usize){unsafe{drop(Box::from_raw(std::ptr::slice_from_raw_parts_mut(p,n)))}}
