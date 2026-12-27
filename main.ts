// Sandbox entrypoint (Node 22, stdlib only, no network, no secrets):
// copy the bind-by-receipt file from the repository root to
// /output/PREDICTED.json. Live trading runs outside the sandbox
// via node/bot.mjs on the entrant's own machine. Deterministic:
// running it twice produces a byte-identical PREDICTED.json copy.
import { copyFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const botDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outputDir, { recursive: true });
copyFileSync(join(botDir, 'PREDICTED.json'), join(outputDir, 'PREDICTED.json'));
console.log('PREDICTED.json copied to output');
