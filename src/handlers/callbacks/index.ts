import * as userService from "../../services/user.js";
import { getLocale } from "../../lib/locale.js";
import type { BotContext } from "../../context.js";
import type { Locale } from "../../lib/locale.js";
import { handleJoinCallback } from "./join.js";
import { handleFinishCallback } from "./finish.js";
import { handleApproveRejectCallback } from "./approveReject.js";
import { handleSettingsCallback } from "./settings.js";

function clearInlineKeyboard(ctx: BotContext): void {
  const msg = ctx.callbackQuery?.message;
  if (msg && "message_id" in msg && ctx.chat?.id) {
    ctx.api
      .editMessageReplyMarkup(ctx.chat.id, msg.message_id, {
        reply_markup: { inline_keyboard: [] },
      })
      .catch(() => {});
  }
}

export async function handleCallbacks(ctx: BotContext): Promise<void> {
  const data = ctx.callbackQuery?.data;

  if (!data) return;

  await ctx.answerCallbackQuery();

  const user = await userService.getUserByTelegramId(String(ctx.from?.id));
  const locale: Locale = user ? getLocale(user) : "en";

  if (user && (await handleSettingsCallback(ctx, data, locale))) {
    clearInlineKeyboard(ctx);
    return;
  }

  if (user && (await handleJoinCallback(ctx, data, locale, user))) {
    clearInlineKeyboard(ctx);
    return;
  }

  if (await handleApproveRejectCallback(ctx, data, locale)) {
    clearInlineKeyboard(ctx);
    return;
  }

  if (user && (await handleFinishCallback(ctx, data, locale, user.id))) {
    clearInlineKeyboard(ctx);
    return;
  }
}
