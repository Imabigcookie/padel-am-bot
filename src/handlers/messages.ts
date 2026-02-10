import type { BotContext } from "../context.js";
import { t, T } from "../i18n/index.js";
import { getLocale } from "../lib/locale.js";
import * as userService from "../services/user.js";
import * as gameService from "../services/game.js";
import * as ratingService from "../services/rating.js";
import * as notifications from "../services/notifications.js";

/** Handle text messages: score input when finishing/editing a game. */
export async function handleTextMessage(ctx: BotContext) {
  const text = ctx.message?.text?.trim();

  if (!text) return;

  const telegramId = String(ctx.from?.id);
  const user = await userService.getUserByTelegramId(telegramId);

  // Score input for finishing game (or editing score)
  if (ctx.session.pendingScoreGameId) {
    const gameId = ctx.session.pendingScoreGameId;
    const locale = getLocale(user!);

    if (!user || !(await gameService.isGameCreator(gameId, user.id))) {
      ctx.session.pendingScoreGameId = undefined;

      return;
    }

    const game = await gameService.getGameById(gameId);

    if (!game) {
      ctx.session.pendingScoreGameId = undefined;

      return;
    }

    const isEdit = game.status === "finished" && game.ratingSnapshot != null;
    const approved = game.players
      .filter((p) => p.status === "approved")
      .sort((a, b) => (a.createdAt > b.createdAt ? 1 : -1));

    if (approved.length !== 4) {
      await ctx.reply("Need 4 approved players to enter score.");

      return;
    }

    const owner = approved.find((p) => p.role === "owner")!;
    const others = approved.filter((p) => p.role !== "owner");
    const team1Ids: [string, string] = [owner.userId, others[0]!.userId];
    const team2Ids: [string, string] = [others[1]!.userId, others[2]!.userId];

    if (!ratingService.validateSetScores(text)) {
      await ctx.reply(t(locale, T.scoreInvalid));

      return;
    }

    const parsed = ratingService.parseScore(text);

    if (!parsed) {
      await ctx.reply(t(locale, T.scoreInvalid));

      return;
    }

    if (isEdit) {
      const snapshot = game.ratingSnapshot as Record<string, number>;
      await ratingService.restoreRatingsFromSnapshot(snapshot);
      await gameService.setGameScore(gameId, text);
    } else {
      const snapshot: Record<string, number> = {};
      for (const p of approved) {
        snapshot[p.userId] = Number(p.user.rating);
      }
      await gameService.setGameScore(gameId, text, snapshot);
    }

    const newRatings = await ratingService.updateRatingsAfterMatch(
      gameId,
      team1Ids,
      team2Ids,
      parsed.team1Sets,
      parsed.team2Sets
    );
    const byTelegramId = new Map<string, number>();
    for (const p of approved) {
      const r = newRatings.get(p.userId);

      if (r != null) byTelegramId.set(p.user.telegramId, r);
    }
    const scoreDisplay = text;
    const ownerTelegramId = owner.user.telegramId;
    await notifications.notifyGameFinished(
      ctx.api,
      gameId,
      scoreDisplay,
      byTelegramId,
      ownerTelegramId
    );
    const ownerNewRating = byTelegramId.get(ownerTelegramId);
    await ctx.reply(
      t(locale, T.gameFinished, {
        score: scoreDisplay,
        rating: ownerNewRating != null ? String(ownerNewRating) : "—",
      })
    );
    ctx.session.pendingScoreGameId = undefined;
    ctx.session.finishGameId = undefined;

    return;
  }
}
