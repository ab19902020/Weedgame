#pragma once
#include <stdint.h>
#include <stddef.h>
#include "quickjs.h"
void soundInstall(JSContext*,JSValue global);
void soundStart();
// Decodes a whole Opus, MP3 or WAV file to planar floats, one channel after the other
float*soundDecode(const uint8_t*,size_t,int*channels,int*frames,int*rate);
JSValue soundBuffer(JSContext*,float*data,int channels,int frames,int rate);
