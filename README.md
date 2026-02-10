# Padel Telegram Bot (Yerevan / Armenia)

Telegram bot for padel players: accounts with Playtomic-style rating, game creation with shareable links, join/approve flow, and post-game score entry with rating updates.

## Stack

- **Node.js 24**, TypeScript
- **grammY** – Telegram bot
- **PostgreSQL** + **Prisma** (Railway-ready)
- **i18n**: English, Russian, Armenian

## Setup

1. **Environment**

   Create `.env`:

   ```env
   BOT_TOKEN=...          # From @BotFather
   DATABASE_URL=...        # PostgreSQL (e.g. Railway)
   ```

2. **Install and DB**

   ```bash
   npm install
   npx prisma generate
   npx prisma migrate deploy   # needs DATABASE_URL
   npx prisma db seed          # seeds 3 courts
   ```

3. **Run**

   ```bash
   npm run build && npm start
   # or dev:
   npm run dev
   ```

## Deploy on Railway

1. Connect the repo and add **PostgreSQL**.
2. Set `BOT_TOKEN` in variables.
3. Build: `npm install && npx prisma generate && npm run build`
4. Start: `npm start`
5. Run migrations (e.g. in a one-off or build): `npx prisma migrate deploy`
6. (Optional) Seed courts once: `npx prisma db seed`

## Features

- **Onboarding**: Language (EN/RU/HY), court side (Left/Right/Both), rating (questions or direct 0–7).
- **Create game**: Court (1 of 3), duration (60/90/120 min), start time (:00 / :30 slots). Share link `t.me/YourBot?start=game_<id>`.
- **Join via link**: Request to join → creator approves/rejects → all players notified.
- **Finish game**: Owner enters score (e.g. `6-4, 6-3`) or closes without score. Ratings update (Playtomic-style 0–7). Owner can **edit score** later; ratings are recalculated from the stored pre-match snapshot.

## Architecture

See [ARCHITECTURE.md](./ARCHITECTURE.md) for DB schema, flows, and tech choices.
