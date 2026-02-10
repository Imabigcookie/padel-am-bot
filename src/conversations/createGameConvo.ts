import type { Conversation } from "@grammyjs/conversations";
import type { Context } from "grammy";
import type { Court } from "../generated/prisma/enums.js";
import { t, T } from "../i18n/index.js";
import { getCourtLabel } from "../lib/courts.js";
import type { BotContext } from "../context.js";
import type { Locale } from "../lib/locale.js";
import * as userService from "../services/user.js";
import * as gameService from "../services/game.js";
import { getBotUsername } from "../bot/config.js";

type Ctx = BotContext;

const DURATIONS = [60, 90, 120] as const;

export async function createGameConvo(conversation: Conversation<Ctx, Context>, ctx: Context) {
  const telegramId = String(ctx.from?.id ?? "");
  const user = await conversation.external(async () => {
    const u = await userService.getUserByTelegramId(telegramId);

    if (!u) return null;

    return {
      id: u.id,
      language: u.language as Locale,
      telegramId: u.telegramId,
      username: u.username ?? undefined,
      firstName: u.firstName ?? undefined,
    };
  });

  if (!user) {
    await ctx.reply(t("en", T.noAccount));

    return;
  }

  const locale = user.language as Locale;
  const courts = gameService.getCourts();

  await ctx.reply(t(locale, T.selectCourt), {
    reply_markup: {
      inline_keyboard: courts.map((c) => [
        { text: getCourtLabel(c, locale), callback_data: `court_${c}` },
      ]),
    },
  });

  const courtCtx = await conversation.waitFor("callback_query:data", {
    otherwise: (c) => c.reply(t(locale, T.selectCourt)),
  });

  await courtCtx.answerCallbackQuery();
  const courtMsg = courtCtx.callbackQuery?.message;

  if (courtMsg && "message_id" in courtMsg && courtCtx.chat?.id) {
    await courtCtx.api.editMessageReplyMarkup(courtCtx.chat.id, courtMsg.message_id, {
      reply_markup: { inline_keyboard: [] },
    });
  }

  const courtData = courtCtx.callbackQuery?.data ?? "";

  if (!courtData.startsWith("court_")) return;

  const courtValue = courtData.replace("court_", "");

  if (!courts.includes(courtValue as Court)) return;

  const court = courtValue as Court;

  await ctx.reply(t(locale, T.selectDuration), {
    reply_markup: {
      inline_keyboard: DURATIONS.map((m) => [
        { text: `${m} ${t(locale, T.minutes)}`, callback_data: `dur_${m}` },
      ]),
      
    },
  });

  const durCtx = await conversation.waitFor("callback_query:data", {
    otherwise: (c) => c.reply(t(locale, T.selectDuration)),
  });

  await durCtx.answerCallbackQuery();
  const durMsg = durCtx.callbackQuery?.message;

  if (durMsg && "message_id" in durMsg && durCtx.chat?.id) {
    await durCtx.api.editMessageReplyMarkup(durCtx.chat.id, durMsg.message_id, {
      reply_markup: { inline_keyboard: [] },
    });
  }

  const durData = durCtx.callbackQuery?.data ?? "";

  if (!durData.startsWith("dur_")) return;

  const durationMinutes = Number(durData.replace("dur_", ""));

  if (!Number.isFinite(durationMinutes)) return;

  // Ask for start time with explicit format hint.
  await ctx.reply(
    `${t(locale, T.selectStartTime)}\n${t(locale, T.enterStartTimeFormat)}`
  );

  let startsAt: Date | null = null;

  // Keep waiting until a valid date-time is provided.
  while (!startsAt) {
    const timeCtx = await conversation.waitFor("message:text", {
      otherwise: (c) => c.reply(t(locale, T.enterStartTimeFormat)),
    });

    const text = timeCtx.message?.text?.trim() ?? "";
    const match = text.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})$/);

    if (!match) {
      await timeCtx.reply(t(locale, T.enterStartTimeFormat));

      continue;
    }

    const [, y, m, d, hh, mm] = match;
    const candidate = new Date(
      Number(y),
      Number(m) - 1,
      Number(d),
      Number(hh),
      Number(mm),
      0,
      0
    );

    if (Number.isNaN(candidate.getTime())) {
      await timeCtx.reply(t(locale, T.enterStartTimeFormat));

      continue;
    }

    startsAt = candidate;
  }

  const gameId = await conversation.external(async () => {
    const game = await gameService.createGame({
      court,
      creatorId: user.id,
      startsAt,
      durationMinutes,
    });

    return game.id;
  });

  await conversation.external(async () => {
    await gameService.addPlayerToGame(gameId, user.id, "approved", "owner");

    return null;
  });

  const botUsername = await conversation.external((c) => getBotUsername(c as Ctx));

  const link = `https://t.me/${botUsername}?start=game_${gameId}`;

  await ctx.reply(t(locale, T.gameCreated), {
    reply_markup: {
      inline_keyboard: [[{ text: t(locale, T.shareGameLink), copy_text: { text: link } }]],
    },
  });
}
