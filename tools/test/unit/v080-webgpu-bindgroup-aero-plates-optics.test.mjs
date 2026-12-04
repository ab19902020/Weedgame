import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  SPOILER_STYLES, STANCE_MODES, STRIPE_MODES, HEADLIGHT_TINTS,
  custTex, registerCustomSlot, resetCustomSlots, defaultCustom, sanitizeCustom,
} from '../../../src/carCustom.js';
import { plateAnchors } from '../../../src/carModel.js';
import { MODELS } from '../../../src/vehicles.js';

test('v0.80 WebGPU BindGroupLayout fix: carCustom uses 16x3 DataTexture instead of 3 uniformArrays', () => {
  const src = fs.readFileSync('src/carCustom.js', 'utf8');
  assert.ok(!src.includes('uniformArray('), 'carCustom.js must NOT allocate extra uniformArrays that exceed Android WebGPU BindGroupLayout limits');
  assert.ok(src.includes('new THREE.DataTexture('), 'carCustom.js must pack custom slots into a single DataTexture');
  assert.equal(custTex.image.width, 16);
  assert.equal(custTex.image.height, 4);   // (v1.2.6: a fourth row, the car's own paint, for body-colour rims)
  resetCustomSlots();
  const s1 = registerCustomSlot({ custom: { ...defaultCustom(0xff0000), twoTone: 2, finish: 3, stripe: 1 } });
  assert.equal(s1, 1);
  const appSrc = fs.readFileSync('src/app.js', 'utf8');
  assert.ok(appSrc.includes("'0.80'"), 'app.js must reset stale WebGL lockout on v0.80 upgrade');
});

test('v0.80 Exact plateAnchors match procedural and GLB car bumpers cleanly', () => {
  for (const k of ['hatch', 'saloon', 'suv', 'sports', 'porsche911', 'rangerover', 'f40']) {
    const def = MODELS[k];
    const anc = plateAnchors(def, k);
    assert.ok(anc.fx > 1.2 && anc.rx < -1.2, `${k}: front/rear X anchors out of range (${anc.fx}, ${anc.rx})`);
    assert.ok(anc.fy >= 0.25 && anc.fy <= 0.85, `${k}: front plate Y out of range (${anc.fy})`);
    assert.ok(anc.ry >= 0.30 && anc.ry <= 0.95, `${k}: rear plate Y out of range (${anc.ry})`);
  }
});

test('v0.80 Expanded car customisation: spoilers, stance, racing stripes, and xenon headlights', () => {
  assert.equal(SPOILER_STYLES.length, 5);
  assert.equal(STANCE_MODES.length, 4);
  assert.ok(STRIPE_MODES.length >= 3);   // (v0.88: ten liveries)
  assert.ok(HEADLIGHT_TINTS.length >= 5);
  const sc = sanitizeCustom({ paint: 0x112233, spoiler: 4, stance: 2, stripe: 1, headlight: 3 });
  assert.equal(sc.spoiler, 4);
  assert.equal(sc.stance, 2);
  assert.equal(sc.stripe, 1);
  assert.equal(sc.headlight, 3);
  const garageSrc = fs.readFileSync('src/garage.js', 'utf8');
  assert.ok(garageSrc.includes('Body & Aero') && garageSrc.includes('Spin: On'), 'Garage must include Body & Aero tab and Spin toggle');
  const vehSrc = fs.readFileSync('src/vehicles.js', 'utf8');
  assert.ok(vehSrc.includes('_placeCustomSpoiler(') && vehSrc.includes('plateAnchors('), 'vehicles.js must render 3D spoilers and use exact plateAnchors');
});

test('v0.80/v0.84 ADS aiming reticle and sniper optical scope exist in HUD and CSS', () => {
  const hudSrc = fs.readFileSync('src/hud.js', 'utf8');
  assert.ok(hudSrc.includes('sniperScope') && hudSrc.includes('reticleEl'));
  const css = fs.readFileSync('www/hud.css', 'utf8');
  for (const sym of ['#reticle.ads', '#sniperScope']) {
    assert.ok(css.includes(sym), `hud.css must style ${sym}`);
  }
});
