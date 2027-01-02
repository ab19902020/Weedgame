// Every core GL constant, for the WebGL 2 object
const fs=require('fs'),[,,header,out]=process.argv
const seen=new Map();for(const [,k,v] of fs.readFileSync(header,'utf8').matchAll(/^#define GL_([A-Z0-9_a-z]+)\s+(0x[0-9A-Fa-f]+|\d+)\s*$/gm))if(!/_(ARB|EXT|KHR|NV|AMD|APPLE|INTEL|MESA|OES|OVR|NVX|SGIS|ATI|IMG|ANGLE)$/.test(k)&&!/^VERSION_|^(ARB|EXT|KHR|NV|AMD|APPLE|INTEL|MESA|OES|OVR|NVX)_/.test(k))seen.set(k,v)
fs.writeFileSync(out,[...seen].map(([k,v])=>`{"${k}",${v}u},`).join('\n')+'\n');console.log(seen.size,'constants')
