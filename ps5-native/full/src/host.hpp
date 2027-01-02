#pragma once
#include <stddef.h>
#include <stdint.h>
#include "quickjs.h"
struct GLStats{int64_t draws,tris,upload,buffers,textures;};
extern GLStats glStats;
void glInstall(JSContext*,JSValue global);
unsigned glScreen(int*w,int*h);
bool bytesOf(JSContext*,JSValueConst,uint8_t*&,size_t&,int*elem=nullptr);
void glPresent(unsigned target,int w,int h);
void uiInstall(JSContext*,JSValue global);
const char*hostBase();
double clockms();
void wasmInstall(JSContext*,JSValue global);
void wasmRelease(JSContext*);void wasmEnd();void glReset();void soundReset();
void hotInstall(JSContext*,JSValue);void hotEnd(JSContext*);
