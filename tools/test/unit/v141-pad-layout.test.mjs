// (v1.4.1) the controller: GTA V's layout, every action reachable, any pad, Android's B not quitting
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const R = f => readFileSync(new URL('../../../' + f, import.meta.url), 'utf8');
const C = R('src/controller.js'), M = R('src/gameMenu.js'), J = R('tools/android/src/uk/greencounty/game/Main.java'), P = R('src/player.js');

test('any connected pad is used, a standard-mapped one first', () => {
  assert.match(C, /p\.mapping === 'standard'\) return p/);
  assert.match(C, /p\.buttons\.length >= 12 && p\.axes\.length >= 2\) any = p/);
});
test('vehicle: R3 looks behind, L3 horn, L3+R3 special, D-pad left taps the station', () => {
  assert.match(C, /I\.padLookBack = buttons\[R3\] && !buttons\[L3\]/);
  assert.match(C, /I\.pressed\.add\('special'\)/);
  assert.match(C, /R\.cycle\(1\)/);
  assert.match(C, /I\.padLookBack = false/);
  assert.match(P, /G\.input\?\.padLookBack/);
});
test('on foot: D-pad right picks up', () => {
  assert.match(C, /else if \(tap\(RIGHT\)\) I\.pressed\.add\('pickup'\)/);
});
test('Circle in the menu takes the open page back, never its first button', () => {
  assert.match(C, /querySelectorAll\('\.menuBack'\)/);
  assert.doesNotMatch(C, /querySelector\('\.preferences button'\)/);
  assert.equal((M.match(/className='menuBack'/g) || []).length, 2);
});
test('in menus the right stick scrolls; the Controls page opens at its top', () => {
  assert.match(C, /const ry = axis\(3\)/);
  assert.match(M, /<h2 tabindex="0">Controls<\/h2>/);
});
test('the pause menu has a Controls page listing every group', () => {
  assert.match(M, /data-go="controls"/);
  for (const h of ['On foot', 'Driving', 'Dirt bike']) assert.ok(M.includes(`['${h}`), h);
  for (const k of ['R2 (RT)', 'L2 (LT)', 'L3 + R3', 'D-pad ←', 'Options (Menu)']) assert.ok(M.includes(k), k);
});
test('Android: pad keys go to the page, Back opens the menu instead of quitting', () => {
  assert.match(J, /public boolean dispatchKeyEvent\(KeyEvent e\)/);
  assert.match(J, /SOURCE_GAMEPAD/);
  assert.match(J, /public void onBackPressed\(\)/);
});
