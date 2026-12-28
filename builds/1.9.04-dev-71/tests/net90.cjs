// reads the saved network: require('./net90.cjs')() gives the message the tile builder starts with
const fs=require('fs');module.exports=(f='/tmp/claude-0/net.bin')=>{const b=fs.readFileSync(f),n=b.readUInt32LE(0),m=JSON.parse(b.subarray(4,4+n)),B=b.buffer.slice(b.byteOffset+4+n,b.byteOffset+b.length),o={};for(const[k,v]of Object.entries(m))o[k]=v.t?new globalThis[v.t](B,v.o,v.n):v.j;return o};
