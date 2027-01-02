#pragma once
#include <stddef.h>
#include <stdint.h>
extern "C"{
 uint8_t*ui_image(const uint8_t*,size_t,uint32_t*w,uint32_t*h);
 void ui_free(uint8_t*,size_t);
}
