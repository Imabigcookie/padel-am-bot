import { t, T } from "../../i18n/index.js";
import * as gameService from "../../services/game.js";
import * as notifications from "../../services/notifications.js";
import type { BotContext } from "../../context.js";
import type { Locale } from "../../lib/locale.js";

export async function handleFinishCallback(
  ctx: BotContext,
  data: string,
  locale: Locale,
  userId: string
): Promise<boolean> {
  if (data.startsWith("finish_")) {
    const gameId = data.replace("finish_", "");
    const isOwner = await gameService.isGameCreator(gameId, userId);

    if (!isOwner) return false;

    const game = await gameService.getGameById(gameId);

    if (!game || game.status === "finished") return false;

    ctx.session.finishGameId = gameId;
    await ctx.reply(t(locale, T.enterScoreOrClose), {
      reply_markup: {
        inline_keyboard: [
          [{ text: t(locale, T.enterScore), callback_data: `score_enter_${gameId}` }],
          [{ text: t(locale, T.closeWithoutScore), callback_data: `score_none_${gameId}` }],
        ],
      },
    });

    return true;
  }

  if (data.startsWith("score_none_")) {
    const gameId = data.replace("score_none_", "");

    if (!(await gameService.isGameCreator(gameId, userId))) return false;

    const game = await gameService.getGameById(gameId);
    await gameService.setGameFinishedNoScore(gameId);
    const creatorTelegramId = game?.creator?.telegramId;
    await notifications.notifyGameFinishedNoScore(ctx.api, gameId, creatorTelegramId);
    ctx.session.finishGameId = undefined;
    await ctx.reply(t(locale, T.gameFinishedNoScore));

    return true;
  }

  if (data.startsWith("score_enter_")) {
    const gameId = data.replace("score_enter_", "");

    if (!(await gameService.isGameCreator(gameId, userId))) return false;

    ctx.session.pendingScoreGameId = gameId;
    await ctx.reply(t(locale, T.enterScoreFormat));

    return true;
  }

  if (data.startsWith("delete_")) {
    const gameId = data.replace("delete_", "");

    if (!(await gameService.isGameCreator(gameId, userId))) return false;

    const game = await gameService.getGameById(gameId);

    if (!game || game.status === "finished") return false;

    await notifications.notifyGameCancelled(ctx.api, game);
    await gameService.deleteGame(gameId);
    await ctx.reply(t(locale, T.gameDeleted));

    return true;
  }

  return false;
}
