#pragma once
// What the Rust library in ui/ offers
#include <stddef.h>
#include <stdint.h>
struct Canvas;struct Ramp;
extern "C"{
int16_t*ui_vorbis(const uint8_t*,size_t,uint32_t*frames,uint32_t*channels,uint32_t*rate);void ui_vorbis_free(int16_t*,size_t);
 uint8_t*ui_image(const uint8_t*,size_t,uint32_t*w,uint32_t*h);
 void ui_free(uint8_t*,size_t);uint8_t*ui_png(const uint8_t*,uint32_t w,uint32_t h,size_t*);
 void ui_font(const char*,size_t,double weight,bool italic,const uint8_t*,size_t);
 Canvas*cv_new(uint32_t,uint32_t);void cv_free(Canvas*);
 void cv_op(Canvas*,uint32_t,const double*,size_t);
 bool cv_style(Canvas*,uint32_t,const char*,size_t);
 void cv_text(Canvas*,bool,const char*,size_t,double x,double y,double max);
 void cv_measure(const Canvas*,const char*,size_t,float(*)[7]);
 void cv_image(Canvas*,Canvas*src,const double(*)[8]);
 void cv_read(const Canvas*,int x,int y,uint32_t w,uint32_t h,uint8_t*);
 void cv_write(Canvas*,const uint8_t*,uint32_t w,uint32_t h,int x,int y,const int(*)[4]);
 Ramp*cv_ramp(uint32_t kind,const double(*)[6]);void cv_stop(Ramp*,double,const char*,size_t);void cv_ink(Canvas*,bool,Ramp*);void cv_ramp_free(Ramp*);
 // The first number is the page: 0 for the game's own, others for pages inside it, which are drawn into the element `into`
 void page_start(uint32_t page,uint32_t into,const char*css,size_t,const char*files,size_t,const char*url,size_t,uint32_t w,uint32_t h);void page_stop(uint32_t);
 void page_ops(uint32_t,const char*,size_t);void page_size(uint32_t,uint32_t,uint32_t);void page_canvas(uint32_t,uint32_t,Canvas*);void page_frame(uint32_t,double);
 void page_box(uint32_t,uint32_t,double(*)[14]);uint32_t page_at(uint32_t,double,double);size_t page_style(uint32_t,uint32_t,const char*,size_t,char*,size_t);
 void page_take(void(*)(const uint8_t*,uint32_t w,uint32_t h,uint32_t from,uint32_t to));void page_scale(float);uint32_t page_spent(size_t);
}
