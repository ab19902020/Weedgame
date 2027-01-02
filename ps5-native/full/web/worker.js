// What a worker of the game can see
import './wasm.js'
import './poly.js'
import './canvas.js'
globalThis.readAsync=(p,done)=>done(readFile(p))
globalThis.decodeAsync=(p,done)=>{const r=decodePicture(typeof p==='string'?readFile(p):p);done(...(r||[null]))}
globalThis.addEventListener=(k,f)=>{globalThis['on'+k]=f}
globalThis.createImageBitmap=async b=>new ImageBitmap(b instanceof Blob?await picture(URL.createObjectURL(b)):{...pixels(b)})
globalThis.WorkerGlobalScope=class{static [Symbol.hasInstance](x){return x===globalThis}}
delete globalThis.window
