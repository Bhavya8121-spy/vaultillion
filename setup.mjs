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
const cfg = () => readFileSync('wrangler.jsonc', 'utf8');

say('1 of 5: sign in to Cloudflare (a browser window opens)');
if (!/logged in/i.test(run(['whoami'], true).out)) run(['login']);
say('2 of 5: make the database');
{                                                                      // your own database, whatever id this copy came with
  run(['d1', 'create', 'vaultillion'], true);                          // fails harmlessly if it already exists
  const list = run(['d1', 'list', '--json'], true).out, at = list.indexOf('[');
  let id; try { id = JSON.parse(list.slice(at, list.lastIndexOf(']') + 1)).find(d => d.name === 'vaultillion')?.uuid; } catch {}
  if (!id) { console.error('Could not find the database.\n' + list); process.exit(1); }
  writeFileSync('wrangler.jsonc', cfg().replace(/("database_id": ")[^"]*/, '$1' + id));
}
say('3 of 5: add the tables (starter answers load on the first visit)');
run(['d1', 'execute', 'vaultillion', '--remote', '--yes', '--file', 'schema.sql']);
say('4 of 5: put the game online');
run(['deploy']);
say('5 of 5: paste your Claude API key (it stays hidden, and goes only to Cloudflare’s secret store)');
run(['secret', 'put', 'ANTHROPIC_API_KEY']);
console.log('\nDone. Your game is at the workers.dev address shown in step 4.');
