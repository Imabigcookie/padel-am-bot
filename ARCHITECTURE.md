# Padel Telegram Bot – Architecture

## Overview

Telegram bot for padel players in Armenia/Yerevan: user accounts with rating, game creation with shareable links, join/approve flow, and post-game score entry with rating updates.

## Tech Stack

| Layer | Technology |
|-------|------------|
| Runtime | Node.js 24 (LTS) |
| Language | TypeScript |
| Telegram | [grammY](https://grammy.dev/) – TypeScript-first, sessions, conversations |
| Database | PostgreSQL (Railway) |
| ORM | Prisma |
| Deployment | Railway.app |

## Database Schema

### Entities

- **User** – Telegram user with profile (language, court side, rating, reliability).
- **Court** – One of 3 courts (name, optional address).
- **Game** – A match: creator, court, start time, duration, status, optional score.
- **GamePlayer** – Participation: user + game, status (pending/approved/rejected), role (owner/player).
- **RatingHistory** – Snapshot after each rated game for audit (optional; we can also derive from games).

### Tables (Prisma)

```
User: id, telegramId (unique), username?, firstName?, language, courtSide, rating (Decimal 0–7), reliability (Decimal 0–1), gamesPlayed, createdAt, updatedAt
Court: id, name, slug (unique), order
Game: id, courtId, creatorId, startsAt, durationMinutes, status (created|in_progress|finished), team1Score, team2Score (nullable), createdAt, updatedAt
GamePlayer: id, gameId, userId, status (pending|approved|rejected), role (owner|player), team (1|2|null until assigned), createdAt
```

- **Rating**: Playtomic-like 0–7 scale (stored as Decimal). **Reliability** (0–1): higher = smaller rating changes after matches.
- **Game status**: `created` (waiting for players), `in_progress` (all 4 approved), `finished` (score entered or closed without score).
- **Score**: `team1Score`, `team2Score` as strings (e.g. `"6-4, 6-3"`) or JSON; when set, game is considered rated and we run rating update.

## Rating System (Playtomic-style)

- **Scale**: 0–7 in 0.5 steps (e.g. 3.0, 4.5).
- **Onboarding**: Short questionnaire (experience, frequency, technique) + optional “I know my rating” input.
- **After a rated match**: Each player’s rating and reliability updated from result and opponents’ levels; higher reliability ⇒ smaller change.

## Flows

### 1. First interaction → Account creation

1. User sends any message.
2. If no User by `telegramId`: start onboarding conversation.
3. Steps: choose language → court side (Left / Right / Both) → rating (questions or direct number) → save User.

### 2. Create game

1. Creator: “Create game” → choose court (1 of 3) → duration (e.g. 60 / 90 / 120 min) → start time (next N slots at :00 and :30).
2. Bot creates Game + GamePlayer (creator, approved), generates **share link**: `t.me/BotName?start=game_<gameId>`.
3. Creator can share link; when someone opens it, bot shows game details and “Request to join”.

### 3. Join via link

1. User opens `t.me/BotName?start=game_<gameId>`.
2. Bot shows game summary; user taps “Request to join”.
3. Create GamePlayer (status: pending). Notify creator: “X requested to join – Approve / Reject”.
4. On Approve/Reject: update GamePlayer; notify requester; if 4th player approved, notify all “Game is full” and set game to in_progress (optional).

### 4. Notifications

- New join request → creator.
- Approved/Rejected → requester.
- Any change (player joined, game full, game cancelled, etc.) → all approved players.
- Game finished (with or without score) → all participants with score and (if rated) new rating.

### 5. Finish game (score & rating)

1. Owner: “Finish game” → “Enter score” or “Close without score”.
2. **Enter score**: input format e.g. `6-4, 6-3` (sets). Validate (one side ≥6 with 2-point gap or 7–6). Save; run rating update for all 4 players; notify everyone (score + new rating).
3. **Close without score**: set status to finished, no rating change; notify all.
4. Owner can “Edit score” for a finished game (re-enter score) → recompute rating and notify again.

## Project Structure

```
src/
  index.ts              # Entry: load env, init bot, start
  bot.ts                # Bot instance, error handling, session
  conversations/
    onboarding.ts       # Language, court side, rating
    createGame.ts      # Court, duration, start time
    joinGame.ts        # Handle start=game_xxx
    finishGame.ts      # Score or close, edit score
  handlers/
    commands.ts        # /start, /menu, /help
    callbacks.ts       # Inline buttons: approve/reject, etc.
  services/
    user.ts            # getOrCreateUser, updateProfile
    game.ts            # createGame, addPlayer, setScore, listGames
    rating.ts          # computeNewRatings (ELO-like)
    notifications.ts   # notifyCreator, notifyPlayers
  i18n/
    index.ts           # t(locale, key)
    ru.ts / en.ts / hy.ts
  db/
    prisma.ts          # PrismaClient singleton
  lib/
    ratingQuestions.ts # Playtomic-based questionnaire
prisma/
  schema.prisma
  seed.ts
```

## Environment (Railway)

- `BOT_TOKEN` – from BotFather
- `DATABASE_URL` – Railway Postgres
- Optional: `WEBHOOK_URL` if using webhooks instead of long polling

## Deployment (Railway)

- Connect repo; add PostgreSQL plugin; set `DATABASE_URL`.
- Build: `npm install && npx prisma generate && npm run build`
- Start: `node dist/index.js` (or `npm start`)
- Run migrations: `npx prisma migrate deploy` (in build or release phase).

## Open Points / Assumptions

- **Courts**: 3 courts seeded by name (e.g. “Court 1”, “Court 2”, “Court 3”); can be edited in DB or later via admin.
- **Start times**: Only :00 and :30; creator picks from next 7 days (configurable).
- **Doubles**: Exactly 4 players; when entering score, teams are fixed (team1 = creator + partner, team2 = other two) unless we add “assign teams” step (can be v2).
- **Rating formula**: ELO-like: expected score from rating difference; actual from set/game result; update with K-factor scaled by reliability (low reliability ⇒ larger K).

If you want different court names, more courts, or a different rating formula, we can adjust the schema and flows accordingly.
