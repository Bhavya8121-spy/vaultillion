// Vaultillion server: a Cloudflare Worker. The Claude key lives here as a secret and never reaches a player.
import { today, dayNumber, todaysSet, question, isVandy, VANDY_OPEN, PER_DAY } from './questions.js';
import SEED from '../seed.sql';
import { PLACES } from './places.js';
import { judge, score, parts, norm, LAUGH } from './judge.js';

const FIRST = 20818;                              // day number of heist #1 (31 Dec 2026)
const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } });
const fail = (status, message) => json({ error: message }, status);
const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
// Players' votes pull the AI's rating toward what people think. The AI counts as five votes.
const VOTE = [1, 5, 9], CROWD = '((a.funny * 5.0 + a.vsum) / (5 + a.votes))';
const tierOf = r => (r >= LAUGH ? 4 : r >= 5.5 ? 3 : r >= 4 ? 2 : r >= 2 ? 1 : 0);

// The stats page opens only with the owner's key. This is the key's fingerprint, which can't be turned back into the key.
const OWNER = '822e01d71bd8282c93df29e2';
// New starter ideas and answers load themselves after an update, once, so publishing needs no database step.
let loaded = null;
const load = DB => loaded ||= (async () => {
  const v = await sha(SEED);
  await DB.batch(['CREATE TABLE IF NOT EXISTS seeds (v TEXT PRIMARY KEY)',
    'CREATE TABLE IF NOT EXISTS visits (day TEXT NOT NULL, player TEXT NOT NULL, src TEXT NOT NULL DEFAULT \'\', PRIMARY KEY (day, player))',
    'CREATE TABLE IF NOT EXISTS feedback (day TEXT NOT NULL, player TEXT NOT NULL, text TEXT NOT NULL, quote INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, player))',
    'CREATE TABLE IF NOT EXISTS owners (player TEXT PRIMARY KEY)'].map(s => DB.prepare(s)));
  if (!(await DB.prepare('INSERT OR IGNORE INTO seeds (v) VALUES (?)').bind(v).run()).meta.changes) return;
  try { await DB.batch(SEED.split(/;\n/).filter(s => s.trim()).map(s => DB.prepare(s))); }
  catch (e) { await DB.prepare('DELETE FROM seeds WHERE v = ?').bind(v).run(); throw e; }
})().catch(e => { loaded = null; console.error('Starter answers did not load', e.message); });

const view = a => ({
  q: a.q, text: a.text, s: a.score, n: a.prior, name: a.name || '', reply: a.reply,
  laugh: !!a.fits && a.funny >= LAUGH, p: a.fits ? parts(a.prior, a.fits, a.funny) : null,
});

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.pathname === '/') {                   // link previews on LinkedIn and X need full addresses
      const page = await env.ASSETS.fetch(new Request(url.origin + '/', { headers: { accept: 'text/html' } }));
      return new Response((await page.text()).replace('content="/share.png"', `content="${url.origin}/share.png"`), { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' } });
    }
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    if (req.method === 'POST') {
      if (req.headers.get('origin') !== url.origin) return fail(403, 'Play from the Vaultillion page.');
      if (Number(req.headers.get('content-length') || 0) > 4000) return fail(413, 'That’s too long.');
    }
    let player = /(?:^|;\s*)vp=([a-f0-9-]{36})/.exec(req.headers.get('cookie') || '')?.[1], cookie = {};
    if (!player) {
      player = crypto.randomUUID();
      // Partitioned lets the game run inside another site's page, such as itch.io, without being able to follow anyone between sites.
      cookie = { 'set-cookie': `vp=${player}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=None; Partitioned` };
    }
    const day = today(), DB = env.DB, route = req.method + ' ' + url.pathname;
    const vandy = VANDY_OPEN && url.searchParams.has('vandy'), SECTION = `a.q ${vandy ? '' : 'NOT '}LIKE 'vu-%'`;   // the two sections never mix
    const mine = async () => (await DB.prepare(`SELECT a.*, i.name FROM answers a LEFT JOIN ideas i ON i.id = a.idea WHERE a.player = ? AND a.day = ? AND ${SECTION} ORDER BY a.id`).bind(player, day).all()).results;
    await load(DB);
    try {
      if (route === 'GET /api/today') {
        const src = (/^[a-z0-9.-]{1,40}$/.exec(url.searchParams.get('from') || '') || [''])[0];
        ctx.waitUntil(DB.prepare('INSERT OR IGNORE INTO visits (day, player, src) VALUES (?, ?, ?)').bind(day, player, src).run().catch(e => console.error('visit', e.message)));
        return json({ day, known: !cookie['set-cookie'], sections: VANDY_OPEN, heist: dayNumber(day) - FIRST + 1, questions: todaysSet(day, vandy).map(({ id, text, cue }) => ({ id, text, cue })), run: (await mine()).map(view) }, 200, cookie);
      }
      if (route === 'POST /api/answer') {
        if (cookie['set-cookie']) return fail(400, 'Turn on cookies for this site, then reload the page.');
        return await answer(req, env, player, day);
      }
      if (route === 'GET /api/after') {
        const run = await mine();
        if (run.length < PER_DAY) return fail(403, 'Finish today’s five questions first.');
        const total = run.reduce((t, a) => t + a.score, 0);
        const others = (await DB.prepare(`SELECT SUM(a.score) AS t FROM answers a WHERE a.day = ? AND a.player IS NOT NULL AND a.player != ? AND ${SECTION} GROUP BY a.player HAVING COUNT(*) = ?`).bind(day, player, PER_DAY).all()).results;
        // Only answers from earlier days: by now a copy counts as an old joke, so nobody gains by reading them.
        const rate = (await DB.prepare(`SELECT a.id, a.q, a.text FROM answers a WHERE ${SECTION} AND a.show = 1 AND a.reports < 2 AND a.fits > 0 AND a.day < ?1 AND (a.player IS NULL OR a.player != ?2) AND NOT EXISTS (SELECT 1 FROM votes v WHERE v.answer = a.id AND v.player = ?2) ORDER BY a.votes, RANDOM() LIMIT 5`).bind(day, player).all()).results;
        const best = (await DB.prepare(`SELECT a.q, a.text, a.votes, ${CROWD} AS rating FROM answers a WHERE ${SECTION} AND a.show = 1 AND a.reports < 2 AND a.fits > 0 AND a.day < ? ORDER BY rating DESC, a.votes DESC LIMIT 15`).bind(day).all()).results;
        return json({
          beat: others.length >= 5 ? Math.round(100 * others.filter(o => o.t < total).length / others.length) : null, players: others.length + 1,
          rate: rate.map(a => ({ ...a, ask: question(a.q)?.text || '' })),
          best: best.map(a => ({ text: a.text, ask: question(a.q)?.text || '', votes: a.votes, tier: tierOf(a.rating) })),
        });
      }
      if (route === 'POST /api/rate') {
        const { id, vote } = await req.json();
        if ((await mine()).length < PER_DAY) return fail(403, 'Finish today’s five questions first.');
        const a = await DB.prepare('SELECT id, funny, votes, vsum, day, player FROM answers WHERE id = ? AND show = 1').bind(Number(id)).first();
        if (!a || a.day >= day || a.player === player) return fail(400, 'You can’t rate that one.');
        if (vote !== 'report' && ![0, 1, 2].includes(vote)) return fail(400, 'Pick one of the three ratings.');
        const added = await DB.prepare('INSERT OR IGNORE INTO votes (player, answer, vote) VALUES (?, ?, ?)').bind(player, a.id, vote === 'report' ? -1 : vote).run();
        if (!added.meta.changes) return fail(409, 'You’ve already rated that one.');
        if (vote === 'report') { await DB.prepare('UPDATE answers SET reports = reports + 1 WHERE id = ?').bind(a.id).run(); return json({ reported: true }); }
        await DB.prepare('UPDATE answers SET votes = votes + 1, vsum = vsum + ? WHERE id = ?').bind(VOTE[vote], a.id).run();
        const before = tierOf((a.funny * 5 + a.vsum) / (5 + a.votes)), now = tierOf((a.funny * 5 + a.vsum + VOTE[vote]) / (6 + a.votes));
        return json({ tier: now, moved: now - before, votes: a.votes + 1 });
      }
      if (route === 'POST /api/feedback') {
        const b = await req.json(), t = String(b.text || '').trim().slice(0, 600);
        if (!(await mine()).length) return fail(403, 'Play a question first, then tell us what you thought.');
        if (!t) return fail(400, 'Write something first.');
        await DB.prepare('INSERT INTO feedback (day, player, text, quote) VALUES (?, ?, ?, ?) ON CONFLICT (day, player) DO UPDATE SET text = excluded.text, quote = excluded.quote').bind(day, player, t, b.quote === true ? 1 : 0).run();
        return json({ ok: true });
      }
      if (route === 'GET /api/stats') {
        if (await sha(req.headers.get('x-key') || '') !== OWNER) return fail(403, 'That link isn’t right. Use the full private link, including the part after #.');
        // Whoever holds the key is the owner, so this browser's own games are left out of the numbers.
        await DB.prepare('INSERT OR IGNORE INTO owners (player) VALUES (?)').bind(player).run();
        return json({ today: day, places: PLACES, ...await stats(DB) }, 200, cookie);
      }
      return fail(404, 'Nothing here.');
    } catch (e) {
      console.error(route, e.message);
      return fail(500, 'Something jammed. Try again in a moment.');
    }
  },
};

async function stats(DB) {
  const real = 'player IS NOT NULL AND player NOT IN (SELECT player FROM owners)';
  // One row per player per day: questions answered and score.
  const runs = `(SELECT day, player, COUNT(*) AS n, SUM(score) AS t FROM answers WHERE ${real} GROUP BY day, player)`;
  const first = `(SELECT player, src, MIN(day) AS day FROM visits WHERE ${real} GROUP BY player)`;
  const [totals, days, sources, questions, feedback, money] = (await DB.batch([
    DB.prepare(`SELECT (SELECT COUNT(DISTINCT player) FROM visits WHERE ${real}) AS visitors, COUNT(DISTINCT player) AS players, COUNT(DISTINCT CASE WHEN n >= 5 THEN player END) AS finished, (SELECT COUNT(*) FROM (SELECT player FROM ${runs} GROUP BY player HAVING COUNT(*) > 1)) AS returned FROM ${runs}`),
    DB.prepare(`SELECT d.day, (SELECT COUNT(*) FROM visits v WHERE v.day = d.day AND v.${real}) AS visitors, (SELECT COUNT(*) FROM ${runs} r WHERE r.day = d.day) AS players, (SELECT COUNT(*) FROM ${runs} r WHERE r.day = d.day AND n >= 5) AS finished, (SELECT ROUND(AVG(t)) FROM ${runs} r WHERE r.day = d.day AND n >= 5) AS score FROM (SELECT day FROM visits UNION SELECT day FROM answers WHERE player IS NOT NULL) d ORDER BY d.day DESC LIMIT 30`),
    DB.prepare(`SELECT f.src, COUNT(*) AS visitors, SUM(EXISTS (SELECT 1 FROM answers a WHERE a.player = f.player)) AS players, SUM(EXISTS (SELECT 1 FROM ${runs} r WHERE r.player = f.player AND r.n >= 5)) AS finished FROM ${first} f GROUP BY f.src ORDER BY visitors DESC`),
    DB.prepare(`SELECT q, COUNT(*) AS n, ROUND(AVG(score)) AS score, SUM(funny >= ${LAUGH}) AS laughs, SUM(norm = '') AS skipped FROM answers WHERE ${real} GROUP BY q ORDER BY n DESC`),
    DB.prepare(`SELECT day, text, quote FROM feedback WHERE ${real} ORDER BY day DESC, rowid DESC LIMIT 100`),
    DB.prepare('SELECT ROUND(SUM(usd), 2) AS usd FROM spend'),
  ])).map(r => r.results);
  return { totals: totals[0], days, sources, questions: questions.map(x => ({ ...x, text: question(x.q)?.text || x.q })), feedback, usd: money[0]?.usd || 0 };
}

async function answer(req, env, player, day) {
  const DB = env.DB, body = await req.json().catch(() => ({}));
  const q = String(body.q || ''), text = String(body.text || '').trim().slice(0, 200), n = norm(text);
  const set = todaysSet(day, isVandy(q)).map(x => x.id);
  if (!set.includes(q)) return fail(409, 'That question has closed. Reload for today’s heist.');
  const had = () => DB.prepare('SELECT a.*, i.name FROM answers a LEFT JOIN ideas i ON i.id = a.idea WHERE a.player = ? AND a.day = ? AND a.q = ?').bind(player, day, q).first();
  const old = await had();
  if (old) return json(view(old));                                    // one try per question per day
  const save = async a => {
    const r = await DB.prepare('INSERT OR IGNORE INTO answers (q, text, norm, idea, fits, funny, reply, score, prior, day, player, src, show) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(q, text, n, a.idea, a.fits, a.funny, a.reply, a.score, a.prior, day, player, 'player', a.show ? 1 : 0).run();
    return r.meta.changes > 0;
  };
  if (!n) { await save({ idea: '', fits: 0, funny: 0, reply: 'Time’s up. I’ve waited centuries, but not for this.', score: 0, prior: 0, show: false }); return json(view(await had())); }

  // Word for word the same as an earlier answer: no AI needed.
  let v = null;
  const same = await DB.prepare('SELECT a.*, i.name, i.how FROM answers a JOIN ideas i ON i.id = a.idea WHERE a.q = ? AND a.norm = ? ORDER BY a.id LIMIT 1').bind(q, n).first();
  if (same) v = { id: same.idea, name: same.name, how: same.how, fits: same.fits, funny: same.day === day ? same.funny : Math.min(3, same.funny), reply: same.day === day ? same.reply : 'Word for word. Somebody already told me that one.', show: false, copy: same.day !== day };
  else {
    const ip = await sha(day + (req.headers.get('cf-connecting-ip') || 'local'));   // scrambled, changes daily
    const [spent, hits] = await DB.batch([
      DB.prepare('SELECT usd FROM spend WHERE day = ?').bind(day),
      DB.prepare('INSERT INTO hits (day, ip, n) VALUES (?, ?, 1) ON CONFLICT (day, ip) DO UPDATE SET n = n + 1 RETURNING n').bind(day, ip),
    ]);
    if ((spent.results[0]?.usd || 0) >= Number(env.DAILY_USD || 1)) return fail(429, 'MIDAS has judged all it can afford today. Come back after midnight Eastern.');
    if (hits.results[0].n > Number(env.IP_LIMIT || 400)) return fail(429, 'Too many answers from this network today. Try again tomorrow.');
    const [ideas, jokes, loved] = (await DB.batch([
      DB.prepare('SELECT id, name, how FROM ideas WHERE q = ? ORDER BY n DESC LIMIT 150').bind(q),
      DB.prepare('SELECT text FROM answers WHERE q = ? AND day < ? AND funny >= 6 ORDER BY id DESC LIMIT 60').bind(q, day),
      DB.prepare(`SELECT a.text, ROUND(${CROWD}) AS rating FROM answers a WHERE a.q = ? AND a.show = 1 AND a.reports < 2 AND a.votes >= 5 AND a.day < ? ORDER BY ABS(${CROWD} - a.funny) DESC, a.votes DESC LIMIT 6`).bind(q, day),
    ])).map(r => r.results);
    const out = await judge(env, q, text, { ideas, jokes: jokes.map(j => j.text), crowd: loved });
    await DB.prepare('INSERT INTO spend (day, usd, calls) VALUES (?, ?, 1) ON CONFLICT (day) DO UPDATE SET usd = usd + excluded.usd, calls = calls + 1').bind(day, out.usd).run();
    if (!out.verdict) { console.error('Unreadable verdict', out.error?.message); return fail(502, 'MIDAS lost its train of thought. Send that again.'); }
    v = out.verdict;
  }
  // Rarity is counted from how things stood this morning, so everyone today is scored alike.
  let prior = 0;
  if (v.fits) {
    const idea = await DB.prepare('SELECT n, day, today FROM ideas WHERE id = ?').bind(v.id).first();
    prior = idea ? Math.max(0, idea.n - (idea.day === day ? idea.today : 0)) : 0;
    if (v.copy) prior = Math.max(prior, 400);                         // a joke from an earlier day is never rare again
  }
  const stored = await save({ idea: v.fits ? v.id : '', fits: v.fits, funny: v.funny, reply: v.reply, score: score(prior, v.fits, v.funny), prior, show: v.show });
  if (stored && v.fits) await DB.prepare('INSERT INTO ideas (id, q, name, how, n, day, today) VALUES (?1, ?2, ?3, ?4, 1, ?5, 1) ON CONFLICT (id) DO UPDATE SET n = n + 1, today = CASE WHEN day = ?5 THEN today + 1 ELSE 1 END, day = ?5').bind(v.id, q, v.name, v.how, day).run();
  return json(view(await had()));
}
