import { t, T } from "../i18n/index.js";
import * as userService from "../services/user.js";
import * as gameService from "../services/game.js";
import { getLocale, toBcp47 } from "../lib/locale.js";
import { getCourtLabel } from "../lib/courts.js";
import type { BotContext } from "../context.js";
import type { Locale } from "../lib/locale.js";
import type { InlineKeyboardButton } from "grammy/types";

export type { BotContext };

export async function handleStart(ctx: BotContext) {
  const telegramId = String(ctx.from?.id ?? "");
  const user = await userService.getOrCreateUser(telegramId);

  if (!user) {
    await ctx.conversation.enter("onboarding");

    return;
  }

  const startPayload = ctx.match;

  if (typeof startPayload === "string" && startPayload.startsWith("game_")) {
    const shortId = startPayload.replace("game_", "").trim();

    if (shortId) {
      let game = await gameService.getGameById(shortId);

      if (!game) game = await gameService.getGameByShortId(shortId);

      if (game) {
        await sendGameJoinFlow(ctx, game, getLocale(user), user);

        return;
      }
    }
  }

  const locale = getLocale(user);
  await ctx.reply(t(locale, T.welcomeBack));
  await sendMainMenu(ctx, locale);
}

async function sendGameJoinFlow(
  ctx: BotContext,
  game: Awaited<ReturnType<typeof gameService.getGameById>>,
  locale: Locale,
  user: { id: string }
) {
  if (!game) return;

  const timeStr = game.startsAt.toLocaleString(toBcp47(locale), {
    dateStyle: "short",
    timeStyle: "short",
  });
  const details = t(locale, T.gameDetails, {
    court: getCourtLabel(game.court, locale),
    duration: String(game.durationMinutes),
    time: timeStr,
  });
  const alreadyIn = await gameService.getGamePlayerByGameAndUser(game.id, user.id);

  if (alreadyIn) {
    await ctx.reply(
      details + "\n\n" + (alreadyIn.status === "approved" ? "You are already in this game." : "Your request is pending.")
    );

    return;
  }

  const approvedCount = await gameService.getApprovedPlayersCount(game.id);

  if (approvedCount >= 4) {
    await ctx.reply(details + "\n\n" + t(locale, T.gameFull));

    return;
  }

  await ctx.reply(details, {
    reply_markup: {
      inline_keyboard: [[{ text: t(locale, T.requestToJoin), callback_data: `join_${game.id}` }]],
    },
  });
}

export async function sendMainMenu(ctx: BotContext, locale: Locale) {
  await ctx.reply(t(locale, T.menu), {
    reply_markup: {
      keyboard: [
        [{ text: t(locale, T.createGame) }],
        [{ text: t(locale, T.myGames) }, { text: t(locale, T.myProfile) }],
      ],
      resize_keyboard: true,
    },
  });
}

export async function handleMenu(ctx: BotContext) {
  const user = await userService.getUserByTelegramId(String(ctx.from?.id));

  if (!user) {
    await ctx.reply(t("en", T.noAccount));

    return;
  }

  await sendMainMenu(ctx, getLocale(user));
}

export async function handleCreateGame(ctx: BotContext) {
  const user = await userService.getUserByTelegramId(String(ctx.from?.id));

  if (!user) {
    await ctx.reply(t("en", T.noAccount));

    return;
  }

  await ctx.conversation.enter("createGame");
}

export async function handleMyGames(ctx: BotContext) {
  const user = await userService.getUserByTelegramId(String(ctx.from?.id));

  if (!user) {
    await ctx.reply(t("en", T.noAccount));

    return;
  }

  const games = await gameService.getGamesWhereUserParticipates(user.id);
  const locale = getLocale(user);

  if (games.length === 0) {
    await ctx.reply(t(locale, T.noGames));

    return;
  }

  const statusKey =
    (s: string) =>
    (s === "created" ? T.statusCreated : s === "finished" ? T.statusFinished : T.statusInProgress);

  const botUsername = await import("../bot/config.js").then((m) => m.getBotUsername(ctx));
  for (const g of games.slice(0, 10)) {
    const timeStr = g.startsAt.toLocaleString(toBcp47(locale), { dateStyle: "short", timeStyle: "short" });
    const line = t(locale, T.gameDetails, {
      court: getCourtLabel(g.court, locale),
      duration: String(g.durationMinutes),
      time: timeStr,
    });
    const link = `https://t.me/${botUsername}?start=game_${g.id}`;
    const isOwner = g.creatorId === user.id;
    const statusLabel = t(locale, statusKey(g.status));
    const buttons: InlineKeyboardButton[] = [];

    if (isOwner && g.status !== "finished") {
      buttons.push({ text: t(locale, T.finishGame), callback_data: `finish_${g.id}` });
      buttons.push({ text: t(locale, T.deleteGame), callback_data: `delete_${g.id}` });
    }

    if (isOwner && g.status === "finished" && g.team1Score) {
      buttons.push({ text: t(locale, T.editScore), callback_data: `score_enter_${g.id}` });
    }

    const inlineKeyboard: InlineKeyboardButton[][] = [];

    if (g.status !== "finished") {
      inlineKeyboard.push([{ text: t(locale, T.shareGameLink), url: link }]);
    }

    if (buttons.length) {
      inlineKeyboard.push(buttons);
    }

    await ctx.reply(
      `${line}\n${isOwner ? ` (${t(locale, T.owner)})` : ""} • ${statusLabel}`,
      {
        reply_markup: inlineKeyboard.length ? { inline_keyboard: inlineKeyboard } : undefined,
      }
    );
  }
}

export async function handleMyProfile(ctx: BotContext) {
  const user = await userService.getUserByTelegramId(String(ctx.from?.id));

  if (!user) {
    await ctx.reply(t("en", T.noAccount));

    return;
  }

  const locale = getLocale(user);
  const name = user.firstName ?? user.username ?? "-";
  const languageLabel =
    user.language === "ru" ? "Русский" : user.language === "hy" ? "Հայերեն" : "English";
  const courtSideKey =
    user.courtSide === "left"
      ? T.courtSideLeft
      : user.courtSide === "right"
      ? T.courtSideRight
      : T.courtSideBoth;
  const courtSide = t(locale, courtSideKey);

  await ctx.reply(
    t(locale, T.profileInfo, {
      name,
      language: languageLabel,
      courtSide,
      rating: String(user.rating),
      gamesPlayed: String(user.gamesPlayed),
    }),
    {
      reply_markup: {
        inline_keyboard: [[{ text: t(locale, T.changeLanguage), callback_data: "change_lang" }]],
      },
    }
  );
}
