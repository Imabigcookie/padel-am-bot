import { t, T } from "../../i18n/index.js";
import * as gameService from "../../services/game.js";
import * as notifications from "../../services/notifications.js";
import type { BotContext } from "../../context.js";
import type { Locale } from "../../lib/locale.js";

export async function handleJoinCallback(
  ctx: BotContext,
  data: string,
  locale: Locale,
  user: { id: string; firstName?: string | null; username?: string | null }
): Promise<boolean> {
  if (!data.startsWith("join_")) return false;

  const gameId = data.replace("join_", "");
  const already = await gameService.getGamePlayerByGameAndUser(gameId, user.id);

  if (already) {
    await ctx.reply(t(locale, T.pending));

    return true;
  }

  const count = await gameService.getApprovedPlayersCount(gameId);

  if (count >= 4) {
    await ctx.reply(t(locale, T.gameFull));

    return true;
  }

  const game = await gameService.getGameById(gameId);

  if (!game) return false;

  const gp = await gameService.addPlayerToGame(gameId, user.id, "pending", "player");
  const requesterName = user.firstName ?? user.username ?? "Someone";
  const rating = Number(gp.user.rating);
  const profileUrl = gp.user.username
    ? `https://t.me/${gp.user.username}`
    : `tg://user?id=${gp.user.telegramId}`;
  const creator = game.creator;
  await notifications.notifyCreatorJoinRequest(
    ctx.api,
    creator.telegramId,
    creator.language as Locale,
    requesterName,
    rating,
    profileUrl,
    gameId,
    gp.id
  );
  await ctx.reply(t(locale, T.pending));

  return true;
}
