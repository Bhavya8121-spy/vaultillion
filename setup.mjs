// One command from nothing to live: node setup.mjs   (safe to run again)
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
const local = process.platform === 'win32' ? 'npx.cmd' : 'npx', shell = process.platform === 'win32';
const run = (args, capture = false) => {
  const r = spawnSync(local, ['wrangler', ...args], { stdio: capture ? ['inherit', 'pipe', 'pipe'] : 'inherit', encoding: 'utf8', shell });
  if (capture) return { ok: r.status === 0, out: (r.stdout || '') + (r.stderr || '') };
  if (r.status !== 0) { console.error(`\nStopped at: wrangler ${args.join(' ')}\nFix what it says above, then run node setup.mjs again.`); process.exit(1); }
};
const say = s => console.log(`\n=== ${s}`);
const NONE = 'YOUR_DATABASE_ID', cfg = () => readFileSync('wrangler.jsonc', 'utf8');

say('1 of 5: sign in to Cloudflare (a browser window opens)');
if (!/logged in/i.test(run(['whoami'], true).out)) run(['login']);
say('2 of 5: make the database');
if (cfg().includes(NONE)) {
  run(['d1', 'create', 'vaultillion'], true);                          // fails harmlessly if it already exists
  const list = run(['d1', 'list', '--json'], true).out, at = list.indexOf('[');
  let id; try { id = JSON.parse(list.slice(at, list.lastIndexOf(']') + 1)).find(d => d.name === 'vaultillion')?.uuid; } catch {}
  if (!id) { console.error('Could not find the database.\n' + list); process.exit(1); }
  writeFileSync('wrangler.jsonc', cfg().replace(NONE, id));
}
say('3 of 5: fill it with the starter answers');
run(['d1', 'execute', 'vaultillion', '--remote', '--yes', '--file', 'schema.sql']);
run(['d1', 'execute', 'vaultillion', '--remote', '--yes', '--file', 'seed.sql']);
say('4 of 5: put the game online');
run(['deploy']);
say('5 of 5: paste your Claude API key (it stays hidden, and goes only to Cloudflare’s secret store)');
run(['secret', 'put', 'ANTHROPIC_API_KEY']);
console.log('\nDone. Your game is at the workers.dev address shown in step 4.');
