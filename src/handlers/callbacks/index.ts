import * as userService from "../../services/user.js";
import { getLocale } from "../../lib/locale.js";
import type { BotContext } from "../../context.js";
import type { Locale } from "../../lib/locale.js";
import type { User } from "../../generated/prisma/client.js";
import { handleJoinCallback } from "./join.js";
import { handleFinishCallback } from "./finish.js";
import { handleApproveRejectCallback } from "./approveReject.js";
import { handleSettingsCallback } from "./settings.js";
import { handleMyGamesCallback } from "./myGames.js";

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

type CallbackHandler = (
  ctx: BotContext,
  data: string,
  locale: Locale,
  user: User | null
) => Promise<boolean>;

async function trySettings(
  ctx: BotContext,
  data: string,
  locale: Locale,
  user: User | null
): Promise<boolean> {
  if (!user) return false;

  return handleSettingsCallback(ctx, data, locale);
}

async function tryMyGames(
  ctx: BotContext,
  data: string,
  _locale: Locale,
  user: User | null
): Promise<boolean> {
  if (!user) return false;

  return handleMyGamesCallback(ctx, data);
}

async function tryJoin(
  ctx: BotContext,
  data: string,
  locale: Locale,
  user: User | null
): Promise<boolean> {
  if (!user) return false;

  return handleJoinCallback(ctx, data, locale, user);
}

async function tryApproveReject(
  ctx: BotContext,
  data: string,
  locale: Locale
): Promise<boolean> {
  return handleApproveRejectCallback(ctx, data, locale);
}

async function tryFinish(
  ctx: BotContext,
  data: string,
  locale: Locale,
  user: User | null
): Promise<boolean> {
  if (!user) return false;

  return handleFinishCallback(ctx, data, locale, user.id);
}

const CALLBACK_HANDLERS: CallbackHandler[] = [
  trySettings,
  tryMyGames,
  tryJoin,
  (ctx, data, locale, _user) => tryApproveReject(ctx, data, locale),
  tryFinish,
];

export async function handleCallbacks(ctx: BotContext): Promise<void> {
  const data = ctx.callbackQuery?.data;

  if (!data) return;

  await ctx.answerCallbackQuery();

  const user = await userService.getUserByTelegramId(String(ctx.from?.id));
  const locale: Locale = user ? getLocale(user) : "en";

  for (const handler of CALLBACK_HANDLERS) {
    const handled = await handler(ctx, data, locale, user);

    if (handled) {
      clearInlineKeyboard(ctx);

      return;
    }
  }
}
