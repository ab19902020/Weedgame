# F1: spray, rain lights, floodlights; race gloves
before('app.js','var WN=class{constructor(t,e){this.G=t,this.arms=e',src('raceWet.js'))
rep('app.js','garage83(this,e);t.scene.add(e),this.props=','garage83(this,e);flood54(this,e,i);t.scene.add(e),this.props=')
rep('app.js','P.lampGlow=new sP(P);','P.lampGlow=new sP(P);P.wet54=new Wet54(P);')
rep('app.js','P.lampGlow.update(),P.hud.update(o14)','P.lampGlow.update(),P.wet54.update(),P.hud.update(o14)')
rep('app.js','N.intensity=4.8*J.sunIntensity+.14*Z.night.value,N.color.copy(Z.sunCol.value).lerp(ot,Z.night.value),F.intensity=(','const f54=et.wet54?.level||0;N.intensity=4.8*J.sunIntensity+.14*Z.night.value+2.1*f54,N.color.copy(Z.sunCol.value).lerp(ot,Z.night.value*(1-.8*f54)),F.intensity=f54*1.15+(')
rep('app.js','e.signalRenderer.nearLights(t,r,24,l)}','e.signalRenderer.nearLights(t,r,24,l),e.wet54?.reflect(r,t,l)}')
rep('app.js','{this.driveArms.skin79=t.handSkin;this.driveArms.cloth79=t.handCloth;let i=t.def;if(i&&/^f1car/.test(i.set||"")){','{this.driveArms.skin79=t.handSkin;this.driveArms.cloth79=t.handCloth;let i=t.def;if(i&&/^f1car/.test(i.set||"")){this.driveArms.skin79=0x34373e;this.driveArms.cloth79=0xe6e4df;')
