import type { Api } from "grammy";
import { t } from "../i18n/index.js";
import type { Locale } from "../i18n/keys.js";
import * as gameService from "./game.js";

export async function notifyCreatorJoinRequest(
  api: Api,
  creatorTelegramId: string,
  creatorLocale: Locale,
  requesterName: string,
  rating: number,
  profileUrl: string,
  _gameId: string,
  gamePlayerId: string
) {
  const msg = t(creatorLocale, "joinRequestReceived", {
    name: requesterName,
    rating: rating.toFixed(2),
    profile: profileUrl,
  });
  await api.sendMessage(creatorTelegramId, msg, {
    reply_markup: {
      inline_keyboard: [
        [
          { text: t(creatorLocale, "approved"), callback_data: `approve_${gamePlayerId}` },
          { text: t(creatorLocale, "rejected"), callback_data: `reject_${gamePlayerId}` },
        ],
      ],
    },
  });
}

export async function notifyRequesterApprovedRejected(
  api: Api,
  userTelegramId: string,
  locale: Locale,
  approved: boolean
) {
  const key = approved ? "youWereApproved" : "youWereRejected";
  await api.sendMessage(userTelegramId, t(locale, key));
}

export async function notifyAllPlayersGameUpdate(
  api: Api,
  gameId: string,
  messageKey: string,
  messageParams?: Record<string, string | number>
) {
  const game = await gameService.getGameById(gameId);

  if (!game) return;

  const approved = game.players.filter((p) => p.status === "approved");
  const localeByUserId = new Map<string, Locale>();
  for (const p of approved) localeByUserId.set(p.user.id, p.user.language as Locale);
  const telegramIds = approved.map((p) => p.user.telegramId);
  for (const telegramId of telegramIds) {
    const gp = approved.find((p) => p.user.telegramId === telegramId);
    const loc = (gp ? localeByUserId.get(gp.user.id) : null) ?? "en";
    const text = messageParams ? t(loc, messageKey, messageParams) : t(loc, messageKey);
    await api.sendMessage(telegramId, text).catch(() => {});
  }
}

/** Notify all approved players about finished game. Optionally skip one telegram id (e.g. owner who already got a reply). */
export async function notifyGameFinished(
  api: Api,
  gameId: string,
  scoreText: string,
  newRatingsByTelegramId: Map<string, number>,
  excludeTelegramId?: string
) {
  const game = await gameService.getGameById(gameId);

  if (!game) return;

  const approved = game.players.filter((p) => p.status === "approved");
  for (const gp of approved) {
    if (excludeTelegramId && gp.user.telegramId === excludeTelegramId) continue;

    const newRating = newRatingsByTelegramId.get(gp.user.telegramId);
    const text = t(gp.user.language as Locale, "gameFinished", {
      score: scoreText,
      rating: newRating != null ? String(newRating) : "—",
    });
    await api.sendMessage(gp.user.telegramId, text).catch(() => {});
  }
}

/** Notify all approved players that game closed without score. Optionally skip one telegram id (e.g. owner who already got a reply). */
export async function notifyGameFinishedNoScore(
  api: Api,
  gameId: string,
  excludeTelegramId?: string
) {
  const game = await gameService.getGameById(gameId);

  if (!game) return;

  const approved = game.players.filter((p) => p.status === "approved");
  for (const gp of approved) {
    if (excludeTelegramId && gp.user.telegramId === excludeTelegramId) continue;

    const text = t(gp.user.language as Locale, "gameFinishedNoScore");
    await api.sendMessage(gp.user.telegramId, text).catch(() => {});
  }
}

/** Notify approved players (except creator) that the game was cancelled. Call before deleting the game. */
export async function notifyGameCancelled(
  api: Api,
  game: { creatorId: string; players: Array<{ userId: string; status: string; user: { telegramId: string; language: string } }> }
) {
  const approved = game.players.filter(
    (p) => p.status === "approved" && p.userId !== game.creatorId
  );
  for (const gp of approved) {
    const text = t(gp.user.language as Locale, "gameCancelled");
    await api.sendMessage(gp.user.telegramId, text).catch(() => {});
  }
}
