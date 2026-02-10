import { t, T } from "../../i18n/index.js";
import * as gameService from "../../services/game.js";
import * as notifications from "../../services/notifications.js";
import type { BotContext } from "../../context.js";
import type { Locale } from "../../lib/locale.js";

export async function handleApproveRejectCallback(
  ctx: BotContext,
  data: string,
  locale: Locale
): Promise<boolean> {
  if (!data.startsWith("approve_") && !data.startsWith("reject_")) return false;

  const gamePlayerId = data.startsWith("approve_") ? data.replace("approve_", "") : data.replace("reject_", "");
  const approved = data.startsWith("approve_");
  const updated = await gameService.updateGamePlayerStatus(gamePlayerId, approved ? "approved" : "rejected");

  if (!updated) return false;

  await notifications.notifyRequesterApprovedRejected(
    ctx.api,
    updated.user.telegramId,
    updated.user.language as Locale,
    approved
  );
  const count = await gameService.getApprovedPlayersCount(updated.gameId);

  if (count === 4) {
    await notifications.notifyAllPlayersGameUpdate(ctx.api, updated.gameId, T.gameFull);
  }

  await ctx.reply(approved ? t(locale, T.approved) : t(locale, T.rejected));

  return true;
}
