#pragma once
#include <stddef.h>
#include <stdint.h>
#include "quickjs.h"
struct GLStats{int64_t draws,tris,upload,buffers,textures;};
extern GLStats glStats;
void glInstall(JSContext*,JSValue global);
bool bytesOf(JSContext*,JSValueConst,uint8_t*&,size_t&,int*elem=nullptr);
void glPresent(unsigned target,int w,int h);void glPresentBetween(unsigned target,int w,int h,double at);double glBetween();extern long betweenCount;
void uiInstall(JSContext*,JSValue global);
const char*hostBase();
double clockms();
void wasmInstall(JSContext*,JSValue global);
void wasmRelease(JSContext*);void wasmEnd();void glReset();void soundReset();
void hotInstall(JSContext*,JSValue);void hotEnd(JSContext*);
