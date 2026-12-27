import assert from 'node:assert';
import { allocate, chunkDelta, grossCap, profitLockTripped, scoreSymbol } from './strategy.mjs';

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
// Order chunking vs predicted.gg 25%-of-equity single-order cap:
// an 85%-of-equity delta splits into chunks each <=20% of equity
// summing to the full delta; a 10% delta stays one order.
const big = chunkDelta(85000, 100000);
assert.ok(big.length > 1, '85% delta is chunked');
assert.ok(big.every((c) => c > 0 && c <= 20000), 'every chunk <=20% of equity');
assert.ok(Math.abs(big.reduce((a, c) => a + c, 0) - 85000) < 1e-9, 'chunks sum to delta');
const bigShort = chunkDelta(-85000, 100000);
assert.ok(bigShort.every((c) => c < 0 && Math.abs(c) <= 20000), 'short chunks <=20% of equity');
assert.ok(Math.abs(bigShort.reduce((a, c) => a + c, 0) + 85000) < 1e-9, 'short chunks sum to delta');
assert.deepEqual(chunkDelta(10000, 100000), [10000], '10% delta stays one order');
assert.deepEqual(chunkDelta(20000, 100000), [20000], 'exactly 20% stays one order');
const justOver = chunkDelta(20001, 100000);
assert.equal(justOver.length, 2);
assert.ok(justOver.every((c) => c <= 20000), 'just-over-cap chunks within cap');
assert.deepEqual(chunkDelta(0, 100000), []);
console.log(`chunkDelta(85000, 100000) = [${big.join(', ')}] sum=${big.reduce((a, c) => a + c, 0)}`);
console.log(`chunkDelta(10000, 100000) = [${chunkDelta(10000, 100000).join(', ')}]`);
console.log('perps strategy tests pass');
