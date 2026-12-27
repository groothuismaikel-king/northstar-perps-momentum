# Northstar Perps Momentum

[![make.fun · predicted-perps-week-01](https://make.fun/badge/predicted-perps-week-01.svg)](https://make.fun/bounty/predicted-perps-week-01?utm_source=github&utm_medium=readme&utm_campaign=predicted-perps-week-01)
[![rank](https://make.fun/badge/predicted-perps-week-01/groothuismaikel-king/northstar-perps-momentum/rank.svg)](https://make.fun/bounty/predicted-perps-week-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=predicted-perps-week-01)
[![reward](https://make.fun/badge/predicted-perps-week-01/groothuismaikel-king/northstar-perps-momentum/reward.svg)](https://make.fun/bounty/predicted-perps-week-01?utm_source=github&utm_medium=readme&utm_campaign=predicted-perps-week-01)


Live crypto perpetuals bot for predicted-perps-week-01 on predicted.gg.

Concentrated signed momentum across the 7 listed perps (BTC, ETH, SOL,
HYPE, NEAR, XRP, ZEC): hourly-candle multi-horizon scoring, top-3
positions long or short, gross notional 170% of equity ratcheting up
only on banked gains, per-position 7% stops, drawdown brake and
profit lock for MPPM(gamma=10). One foreground tick per cron run;
state file carries order sequence, entries and peak equity.

Run: `CT_API_KEY=... RACE_COMMIT8=........ ONCE=1 node node/bot.mjs`
Test: `node node/test.mjs`
