import assert from 'node:assert';
import { allocate, grossCap, profitLockTripped, scoreSymbol } from './strategy.mjs';

// Rising series scores positive, falling negative, flat near zero.
const up = Array.from({ length: 200 }, (_, i) => 100 * Math.exp(i * 0.0012));
const down = Array.from({ length: 200 }, (_, i) => 100 * Math.exp(-i * 0.0012));
const flat = Array.from({ length: 200 }, () => 100);
assert.ok(scoreSymbol(up).score > 0.01, 'uptrend scores positive');
assert.ok(scoreSymbol(down).score < -0.01, 'downtrend scores negative');
assert.ok(Math.abs(scoreSymbol(flat).score) < 0.001, 'flat scores ~0');
assert.equal(scoreSymbol([1, 2, 3]).score, 0, 'short history scores 0');

// Ratchet: decisive start, up on gains, down on losses, flat on DD.
assert.equal(grossCap(100000, 100000), 1.7);
assert.ok(grossCap(105000, 105000) > 1.7, 'ratchets up on gains');
assert.ok(grossCap(96000, 100000) < 1.7, 'cuts when behind');
assert.equal(grossCap(92000, 100000), 0, 'drawdown brake flats');

// Allocation: max 3, signed, leader capped, weak field stays cash.
const scored = [
  { symbol: 'A', score: 0.08, price: 10 }, { symbol: 'B', score: -0.05, price: 10 },
  { symbol: 'C', score: 0.03, price: 10 }, { symbol: 'D', score: 0.02, price: 10 },
];
const alloc = allocate(scored, 1.7);
assert.equal(alloc.size, 3);
assert.ok(alloc.get('A') > 0 && alloc.get('A') <= 0.85);
assert.ok(alloc.get('B') < 0, 'shorts allowed');
assert.equal(allocate([{ symbol: 'A', score: 0.001, price: 10 }], 1.7).size, 0);

assert.ok(profitLockTripped(109000, 112000), 'lock on give-back');
assert.ok(!profitLockTripped(101000, 101500), 'no lock when small');
console.log('perps strategy tests pass');
