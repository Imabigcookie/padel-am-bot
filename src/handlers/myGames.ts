import { t, T } from "../i18n/index.js";
import * as userService from "../services/user.js";
import * as gameService from "../services/game.js";
import { getLocale, toBcp47 } from "../lib/locale.js";
import { getCourtLabel } from "../lib/courts.js";
import { getAuthenticatedUser } from "../lib/auth.js";
import type { BotContext } from "../context.js";
import type { Locale } from "../lib/locale.js";
import type { InlineKeyboardButton } from "grammy/types";

const PAGE_SIZE = 5;
const GROUP_STATUSES = ["created", "in_progress", "finished"] as const;
export type GroupStatus = (typeof GROUP_STATUSES)[number];

function statusToKey(s: string): keyof typeof T {
  return s === "created" ? T.statusCreated : s === "finished" ? T.statusFinished : T.statusInProgress;
}

function groupGamesByStatus(
  games: Awaited<ReturnType<typeof gameService.getGamesWhereUserParticipates>>
): Record<GroupStatus, typeof games> {
  const grouped = { created: [] as typeof games, in_progress: [] as typeof games, finished: [] as typeof games };
  for (const g of games) {
    const status = (g.status === "created" || g.status === "finished" ? g.status : "in_progress") as GroupStatus;
    grouped[status].push(g);
  }

  return grouped;
}

export type GameForCard = Awaited<ReturnType<typeof gameService.getGamesWhereUserParticipates>>[number];

export async function sendGameCard(
  api: BotContext["api"],
  chatId: number,
  g: GameForCard,
  userId: string,
  locale: Locale,
  botUsername: string
) {
  const timeStr = g.startsAt.toLocaleString(toBcp47(locale), { dateStyle: "short", timeStyle: "short" });
  const line = t(locale, T.gameDetails, {
    court: getCourtLabel(g.court, locale),
    duration: String(g.durationMinutes),
    time: timeStr,
  });
  const link = `https://t.me/${botUsername}?start=game_${g.id}`;
  const isOwner = g.creatorId === userId;
  const statusLabel = t(locale, statusToKey(g.status));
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

  if (buttons.length) inlineKeyboard.push(buttons);

  await api.sendMessage(chatId, `${line}\n${isOwner ? ` (${t(locale, T.owner)})` : ""} • ${statusLabel}`, {
    reply_markup: inlineKeyboard.length ? { inline_keyboard: inlineKeyboard } : undefined,
  });
}

function buildGroupRows(
  games: Awaited<ReturnType<typeof gameService.getGamesWhereUserParticipates>>,
  locale: Locale
): InlineKeyboardButton[][] {
  const grouped = groupGamesByStatus(games);
  const rows: InlineKeyboardButton[][] = [];
  for (const status of GROUP_STATUSES) {
    const count = grouped[status].length;

    if (count > 0) {
      rows.push([{ text: `${t(locale, statusToKey(status))} (${count})`, callback_data: `mygames_${status}_0` }]);
    }
  }

  return rows;
}

export async function handleMyGames(ctx: BotContext) {
  const user = await getAuthenticatedUser(ctx);

  if (!user) return;

  const games = await gameService.getGamesWhereUserParticipates(user.id);
  const locale = getLocale(user);

  if (games.length === 0) {
    await ctx.reply(t(locale, T.noGames));

    return;
  }

  await ctx.reply(t(locale, T.myGamesChooseGroup), {
    reply_markup: { inline_keyboard: buildGroupRows(games, locale) },
  });
}

export async function sendMyGamesPage(
  ctx: BotContext,
  status: GroupStatus,
  page: number,
  user: NonNullable<Awaited<ReturnType<typeof userService.getUserByTelegramId>>>,
  locale: Locale
) {
  const games = await gameService.getGamesWhereUserParticipates(user.id);
  const grouped = groupGamesByStatus(games);
  const list = grouped[status];
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const safePage = Math.max(0, Math.min(page, totalPages - 1));
  const start = safePage * PAGE_SIZE;
  const pageGames = list.slice(start, start + PAGE_SIZE);

  const botUsername = await import("../bot/config.js").then((m) => m.getBotUsername(ctx));
  const chatId = ctx.chat!.id;

  for (const g of pageGames) {
    await sendGameCard(ctx.api, chatId, g, user.id, locale, botUsername);
  }

  const nav: InlineKeyboardButton[] = [];

  if (totalPages > 1) {
    if (safePage > 0) nav.push({ text: t(locale, T.myGamesPrev), callback_data: `mygames_${status}_${safePage - 1}` });

    if (safePage < totalPages - 1) nav.push({ text: t(locale, T.myGamesNext), callback_data: `mygames_${status}_${safePage + 1}` });
  }

  nav.push({ text: t(locale, T.myGamesBack), callback_data: "mygames_back" });

  await ctx.api.sendMessage(chatId, t(locale, T.myGamesPageOf, { page: String(safePage + 1), total: String(totalPages) }), {
    reply_markup: { inline_keyboard: [nav] },
  });
}

export async function sendMyGamesGroupList(ctx: BotContext) {
  const user = await userService.getUserByTelegramId(String(ctx.from?.id));

  if (!user) return;

  const locale = getLocale(user);
  const games = await gameService.getGamesWhereUserParticipates(user.id);
  await ctx.reply(t(locale, T.myGamesChooseGroup), {
    reply_markup: { inline_keyboard: buildGroupRows(games, locale) },
  });
}
