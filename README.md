# Vaultillion

You're a raccoon with a drill, robbing a bank. Every day there are five silly questions and 90 seconds for each. An AI robot called MIDAS scores your answers, and the rare, funny ones drill deepest.

**Play it: https://vaultillion.dailyheist.workers.dev** (free, no signup)

![The raccoon wins the top prize, One in a Vaultillion](docs/screenshot.png)

## Tell me what you think

Played it? [Open an issue](https://github.com/Bhavya8121-spy/vaultillion/issues/new) and tell me:

1. Was there a score that felt unfair? Paste your answer and the score.
2. Where did you get stuck or bored?
3. Would you come back tomorrow?

## How it's built

A Cloudflare Worker serves the game and keeps answers in a D1 database. Claude Haiku rates each answer for humor and sense, and the server works out the points. The front end is plain JavaScript drawing pixel art on a canvas. I built it with Claude.

The counts in `seed.sql` are starting estimates of how common each idea is. They are not real players.

## Run your own copy

You need [Node.js](https://nodejs.org) 22 or newer, a free [Cloudflare](https://dash.cloudflare.com/sign-up) account and a Claude API key from [platform.claude.com](https://platform.claude.com). In this folder:

    npm install
    npm run setup

Setup signs you in, makes the database, puts the game online and asks for your key. The key goes to Cloudflare's secret store. Never put it in a file here or on GitHub.

Make a separate key for this game, so you can switch it off without breaking anything else.

## Before you share the link

    ANTHROPIC_API_KEY=your-key npm run check-judge

This sends eight known answers to the real judge. If the good jokes don't win, edit the calibration lines in `src/judge.js`.

## Running it

| Command | What it does |
|---|---|
| `npm run stats` | Players, judge calls and dollars for each day |
| `npm run newest` | The latest answers, with their ids |
| `npm run logs` | Live errors |
| `npm run deploy` | Puts your changes online |

Hide an answer from other players: `npx wrangler d1 execute vaultillion --remote --command "UPDATE answers SET show = 0 WHERE id = 123"`

Settings are in `wrangler.jsonc`: the model, the most to spend in a day (`DAILY_USD`) and the most answers from one network (`IP_LIMIT`). Questions are in `src/questions.js`, in groups of five. New starter ideas and jokes go in `seed.sql`, and the game loads them by itself after the next deploy.

## Seeing who plays

`/stats.html` shows visitors, players, where they came from and their feedback. It opens only with a private link. To use your own key in a copy, put the first 24 characters of its SHA-256 in `OWNER` in `src/index.js`, then open `/stats.html#your-key`. Places the game is posted are listed in `src/places.js`.

## How scoring works

- **Rare, up to 45.** Halves once about 40 people have used the idea. Counted from that morning, so everyone that day is scored alike.
- **Funny, up to 40.** Claude's 0 to 10 rating times four. A 7 or higher makes MIDAS laugh and pays at least 90.
- **Makes sense, up to 15.**
- **Copies.** A joke from an earlier day gets 3 out of 10 at most for funny, and no rarity.
- **Votes.** After finishing, players rate answers from earlier days. The AI's rating counts as five votes, so real votes soon outweigh it. Answers with five or more votes are shown to the judge as examples of what players like.

## What is stored

Answers, ratings, feedback, a random id in a cookie, the days it visited, the site that sent it, and a scrambled network address that changes daily. No names, emails or raw addresses.
