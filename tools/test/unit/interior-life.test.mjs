// v0.93: what you can do inside: the bank account, the scratchcards, sleeping at home
import test from 'node:test';
import assert from 'node:assert/strict';
import { deposit, withdraw } from '../../../src/bankJobs.js';
import { CARDS, scratch, cardReturn, SHOP_ITEMS } from '../../../src/shopping.js';
import { sleepHours, BED, FRIDGE } from '../../../src/homeLife.js';

test('bank: pay in and take out, never more than there is', () => {
  const me = { cash: 300, bank: 0 };
  assert.equal(deposit(me, 500), 300); assert.deepEqual([me.cash, me.bank], [0, 300]);
  assert.equal(withdraw(me, 120), 120); assert.deepEqual([me.cash, me.bank], [120, 180]);
  assert.equal(withdraw(me, 1000), 180); assert.deepEqual([me.cash, me.bank], [300, 0]);
  assert.equal(deposit(me, -5), 0);
});
test('scratchcards: the house wins in the end, but they do pay out', () => {
  for (const c of Object.values(CARDS)) { const r = cardReturn(c); assert.ok(r > 0.8 && r < 0.95, c.name + ' ' + r); }
  assert.equal(scratch(CARDS.lucky, () => 0), 10000, 'the very luckiest scratch: the jackpot');
  assert.equal(scratch(CARDS.lucky, () => 0.999), 0);
  let k = 7, won = 0; const r = () => ((k = k * 16807 % 2147483647) / 2147483647);
  for (let i = 0; i < 2000; i++) if (scratch(CARDS.lucky, r)) won++;
  assert.ok(won > 400 && won < 560, 'about one in four wins something: ' + won);
});
test('shop food heals, water and coffee sober you up', () => {
  for (const [nm, pr, hp, sober] of SHOP_ITEMS) { assert.ok(pr > 0 && pr < 5, nm); assert.ok(hp > 0 || sober > 0, nm); }
});
test('sleep: through the night to 07:00, by day a nap', () => {
  assert.equal(sleepHours(23), 8); assert.equal(sleepHours(2), 5); assert.equal(sleepHours(20), 11); assert.equal(sleepHours(13), 3); assert.equal(sleepHours(7), 3);
  assert.ok(BED.test('bed2') && !BED.test('bedside')); assert.ok(FRIDGE.test('fridge') && FRIDGE.test('fridge2'));
});
