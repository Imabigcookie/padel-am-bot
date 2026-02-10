# Running the application locally (long polling)

By default, the bot runs in **long polling** mode: it opens a connection to Telegram and pulls updates.  
You **do not** need a public URL or web server to test it locally.

## Prerequisites

- **Node.js 24** (see `.nvmrc`; use `nvm use` if you use nvm)
- **PostgreSQL** (local instance or a cloud URL, e.g. from Railway)
- A **Telegram bot token** from [@BotFather](https://t.me/BotFather)

## 1. Install dependencies

```bash
npm install
```

## 2. Environment variables

Create a `.env` file in the project root:

```env
BOT_TOKEN=123456789:ABCdef...
DATABASE_URL=postgresql://user:password@localhost:5432/padel_bot
```

- **BOT_TOKEN**: from BotFather.
- **DATABASE_URL**: your Postgres connection string (add `?sslmode=require` if needed for cloud DBs like Railway).

If you previously had `WEBHOOK_URL` and `PORT` in `.env`, they are now ignored.

## 3. Database

Generate the Prisma client and apply migrations:

```bash
npx prisma generate
npx prisma migrate deploy
```

Seed the three courts (Multi, Orange, Vardanyants):

```bash
npm run db:seed
```

## 4. Run the bot (long polling)

Build and start:

```bash
npm run build
npm start
```

For development with auto‑reload:

```bash
npm run dev
```

On startup the app will:

1. Connect to the database.
2. Start the Telegram bot in **long polling** mode (`bot.start`).

You can now talk to the bot in Telegram; no extra server or ngrok tunnel is required.

## (Optional) Using webhooks in the future

If you want to switch to webhooks later (e.g. for production):

1. Expose an HTTPS URL (via a reverse proxy / load balancer / ngrok).
2. Create a separate entrypoint (for example `src/index.webhook.ts`) that:
   - Calls `bot.api.setWebhook({ url: "https://your-domain.com/webhook" })`
   - Runs an HTTP server and forwards `POST /webhook` requests to `bot.handleUpdate`.
3. Point your hosting platform to that webhook entrypoint instead of `src/index.ts`.

See the grammY docs for webhook examples: <https://grammy.dev/guide/deployment-types#webhooks>.

