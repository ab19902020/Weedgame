//! One set of fonts for the page and for every canvas: the game's own files and the ones in fonts/.
use parley::{FontContext,GenericFamily,fontique::{Blob,Collection,CollectionOptions,FontInfoOverride,FontStyle,FontWeight,SourceCache}};
use std::{cell::RefCell,sync::{Arc,Mutex,atomic::{AtomicU32,Ordering::*}}};
static ROUND:AtomicU32=AtomicU32::new(0);
static ALL:Mutex<Option<FontContext>>=Mutex::new(None);
/// Adds a font file to a family. weight 0 keeps the weights that the file has.
pub fn add(family:&str,weight:f32,italic:bool,bytes:&[u8]){
    let mut all=ALL.lock().unwrap();
    let f=all.get_or_insert_with(||FontContext{source_cache:SourceCache::new_shared(),collection:Collection::new(CollectionOptions{shared:false,system_fonts:false})});
    let data=blitz_dom::decode_font_bytes(bytes).into_owned();
    f.collection.register_fonts(Blob::new(Arc::new(data)),Some(FontInfoOverride{family_name:Some(family),weight:(weight>0.).then(||FontWeight::new(weight)),style:Some(if italic{FontStyle::Italic}else{FontStyle::Normal}),..Default::default()}));
    ROUND.fetch_add(1,Release);
}
/// The families for text without a name of its own, and for letters that a named font lacks.
pub fn finish(line_emoji:bool)->FontContext{
    let mut f=ALL.lock().unwrap().clone().expect("no fonts");
    let c=&mut f.collection;
    let ids=|c:&mut Collection,n:&[&str]|n.iter().filter_map(|n|c.family_id(n)).collect::<Vec<_>>();
    let emoji=if line_emoji{"Line Emoji"}else{"Emoji"};
    let sans=ids(c,&["Roboto","Symbols","Math","Signs",emoji]);let mono=ids(c,&["Mono","Roboto","Symbols","Math","Signs",emoji]);let em=ids(c,&[emoji,"Symbols","Signs"]);
    for g in [GenericFamily::SansSerif,GenericFamily::SystemUi,GenericFamily::Serif,GenericFamily::Cursive,GenericFamily::Fantasy,GenericFamily::UiSansSerif]{c.set_generic_families(g,sans.iter().copied())}
    for g in [GenericFamily::Monospace,GenericFamily::UiMonospace]{c.set_generic_families(g,mono.iter().copied())}
    c.set_generic_families(GenericFamily::Emoji,em.iter().copied());
    for s in ["Latn","Zyyy","Zinh","Grek","Zsym","Zmth"]{c.set_fallbacks(parley::fontique::FallbackKey::new(s.parse::<parley::fontique::Script>().unwrap(),None),sans.iter().copied());}
    f
}
thread_local!{static MINE:RefCell<Option<(u32,FontContext)>>=const{RefCell::new(None)}}
/// Changes when a font was added
pub fn round()->u32{ROUND.load(Acquire)}
pub fn with<R>(go:impl FnOnce(&mut FontContext)->R)->R{MINE.with_borrow_mut(|m|{let r=round();if m.as_ref().is_none_or(|m|m.0!=r){*m=Some((r,finish(true)))}go(&mut m.as_mut().unwrap().1)})}
