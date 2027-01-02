// The script and the graphics driver run side by side: every GL call is written down here and carried out, in order, by one thread that owns the context.
// A call that needs an answer waits for everything before it. Nothing else in the program may call GL.
#pragma once
#include <stddef.h>
#include <stdint.h>
#include <new>
#include <tuple>
#include <utility>
#include <type_traits>
namespace glq{
struct Head{void(*run)(void*);uint64_t size;};
void start();                          // makes the thread
void*room(size_t n);                   // space for one command; the thread has the earlier ones
void wrote(size_t n);
void submit();                         // lets the thread start on what was written
void finish();                         // and waits until it is done
extern void(*idle)();                 // called on the thread while it waits and between batches
void presented();                      // called on the thread after each picture
void pace();                           // the script may be one picture ahead, not more
void*data(const void*p,size_t n);      // a copy that lives until the next command has run
extern long waits;extern double waited;
template<class L> void put(L l){
 constexpr size_t size=(sizeof(Head)+sizeof(L)+31)&~15u;static_assert(alignof(L)<=16);
 auto p=(char*)room(size);auto h=(Head*)p;h->size=size;h->run=[](void*q){auto f=(L*)q;(*f)();f->~L();};new(p+16)L(std::move(l));wrote(size);}
template<class...P,class...A> void gl(void(*f)(P...),A...a){put([f,t=std::tuple<P...>((P)a...)]{std::apply(f,t);});}
template<class L> auto ask(L l){using R=decltype(l());if constexpr(std::is_void_v<R>){put([&l]{l();});finish();}else{R r{};put([&l,&r]{r=l();});finish();return r;}}
}
