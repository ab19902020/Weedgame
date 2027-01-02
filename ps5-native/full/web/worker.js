// What a worker of the game can see
import './poly.js'
globalThis.readAsync=(p,done)=>done(readFile(p))
globalThis.decodeAsync=(p,done)=>done(null)
globalThis.WorkerGlobalScope=class{static [Symbol.hasInstance](x){return x===globalThis}}
delete globalThis.window
