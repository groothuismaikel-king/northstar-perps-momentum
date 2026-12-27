// Northstar Perps Momentum — pure strategy math (no I/O, unit-tested).
//
// Lessons from three lost predicted.gg races: thin diversified sizing
// returned +0.14% (rank 384/899) and +0.38% (189/937) while the paid
// zone was concentrated, volatile, ratcheting (+6.6%..+22.6% top-10).
// Perps add two tools spot races lacked: shorts and up to 5x leverage,
// but MPPM(gamma=10) punishes variance hard and one liquidation scores
// the floor. So: concentrate in the 3 strongest signed momentum names
// among the 7 listed perps, gross notional starting at 170% of equity
// (well under the 5x cap), ratchet up only on banked gains, cut hard
// on drawdown, per-position stops, and a profit lock that banks a
// good week instead of donating it back.

export const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

export function ema(values, period) {
  if (!values.length) return 0;
  const k = 2 / (period + 1);
  let e = values[0];
  for (const v of values.slice(1)) e = v * k + e * (1 - k);
  return e;
}

const ret = (closes, bars) =>
  closes.length > bars ? closes.at(-1) / closes.at(-1 - bars) - 1 : 0;

// Score one perp from hourly closes (~168 bars per week). Momentum must
// agree across horizons: 6h, 24h, 72h and fast-vs-slow EMA. Volatility
// is penalised mildly; a wild name that is trending still outranks a
// calm name going nowhere. Sign carries direction (long +, short -).
export function scoreSymbol(closes) {
  const clean = (closes ?? []).filter((x) => typeof x === 'number' && x > 0);
  if (clean.length < 80) return { score: 0, price: clean.at(-1) ?? 0 };
  const price = clean.at(-1);
  const fast = ema(clean.slice(-72), 12);
  const slow = ema(clean.slice(-168), 48);
  const trend = (fast - slow) / slow;
  const r6h = ret(clean, 6);
  const r24h = ret(clean, 24);
  const r72h = ret(clean, 72);
  const rets = [];
  for (let i = clean.length - 48; i < clean.length; i++) {
    rets.push(Math.log(clean[i] / clean[i - 1]));
  }
  const mean = rets.reduce((a, b) => a + b, 0) / rets.length;
  const sd = Math.sqrt(rets.reduce((a, b) => a + (b - mean) ** 2, 0) / rets.length);
  const dailyVol = sd * Math.sqrt(24);
  // Horizons fighting each other = trap, not momentum: quarter weight.
  const agree =
    Math.sign(r6h) === Math.sign(r24h) && Math.sign(trend) === Math.sign(r24h)
      ? 1
      : 0.25;
  const raw = 2.0 * trend + 1.2 * r6h + 1.0 * r24h + 0.5 * r72h;
  const score = agree * raw - Math.sign(raw) * 0.25 * Math.max(0, dailyVol - 0.06);
  return { score, price, trend, r6h, r24h, r72h, dailyVol };
}

// Gross notional cap (fraction of equity) as a ratchet on banked
// gains. 170% to start — decisive versus the old 20-40% caps, still
// far from liquidation territory at these position sizes — stepping
// up only when genuinely ahead, down hard when behind.
export function grossCap(equity, peakEquity) {
  const gain = equity / 100000 - 1;
  const dd = peakEquity > 0 ? (peakEquity - equity) / peakEquity : 0;
  if (dd >= 0.07) return 0; // drawdown brake: flat, protect the score
  if (gain >= 0.08) return 2.6;
  if (gain >= 0.04) return 2.3;
  if (gain >= 0.015) return 2.0;
  if (gain <= -0.03) return 0.9;
  if (gain <= -0.015) return 1.25;
  return 1.7;
}

// Pick the top signed names and size them. At most 3 positions, the
// leader may take up to 85% of equity notional, weights follow score
// strength. A weak field (best |score| tiny) sits mostly in cash:
// MPPM > 0 needs beating cash, and cash beats a coin flip after fees,
// funding and variance.
export function allocate(scored, cap) {
  const ranked = scored
    .filter((s) => Number.isFinite(s.score) && s.price > 0 && Math.abs(s.score) > 0.006)
    .sort((a, b) => Math.abs(b.score) - Math.abs(a.score));
  const picks = ranked.slice(0, 3);
  if (!picks.length || cap <= 0) return new Map();
  const strength = clamp(Math.abs(picks[0].score) / 0.05, 0.35, 1);
  const gross = cap * strength;
  const total = picks.reduce((a, s) => a + Math.abs(s.score), 0);
  const out = new Map();
  for (const s of picks) {
    const w = Math.min(0.85, (gross * Math.abs(s.score)) / total);
    out.set(s.symbol, Math.sign(s.score) * w);
  }
  return out;
}

// predicted.gg rejects any single order above 25% of equity
// (HTTP 422 size_cap), while targets here reach 85% of equity, so a
// rebalance delta must be split before ordering. Chunk evenly into
// the fewest orders each at most 20% of equity (safely under the
// cap, and no tiny remainder order); chunks sum to the full delta.
// A delta already within the cap stays a single order.
export const MAX_ORDER_FRACTION = 0.2;

export function chunkDelta(deltaNotional, equity, maxFraction = MAX_ORDER_FRACTION) {
  if (!Number.isFinite(deltaNotional) || deltaNotional === 0) return [];
  if (!(equity > 0) || !(maxFraction > 0)) return [];
  const cap = equity * maxFraction;
  const n = Math.ceil(Math.abs(deltaNotional) / cap);
  return Array.from({ length: n }, () => deltaNotional / n);
}

// Profit lock: once meaningfully ahead, a trailing give-back flattens
// the book for a cooling-off period. Winners in earlier races went to
// cash while ahead; losers kept donating gains.
export function profitLockTripped(equity, peakEquity) {
  const gain = equity / 100000 - 1;
  const giveBack = peakEquity > 0 ? (peakEquity - equity) / peakEquity : 0;
  if (gain >= 0.08 && giveBack >= 0.02) return true;
  if (gain >= 0.04 && giveBack >= 0.028) return true;
  return false;
}
