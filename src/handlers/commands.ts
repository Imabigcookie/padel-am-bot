import { t, T } from "../i18n/index.js";
import * as userService from "../services/user.js";
import * as gameService from "../services/game.js";
import { getLocale, toBcp47 } from "../lib/locale.js";
import { getCourtLabel } from "../lib/courts.js";
import { getAuthenticatedUser } from "../lib/auth.js";
import type { BotContext } from "../context.js";
import type { Locale } from "../lib/locale.js";

export type { BotContext };

const LANGUAGE_LABELS: Record<string, string> = {
  en: "English",
  ru: "Русский",
  hy: "Հայերեն",
};

function getLanguageLabel(lang: string | null | undefined): string {
  return LANGUAGE_LABELS[lang ?? "en"] ?? "English";
}

function getCourtSideTranslationKey(side: string | null | undefined): keyof typeof T {
  if (side === "left") return T.courtSideLeft;

  if (side === "right") return T.courtSideRight;

  return T.courtSideBoth;
}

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
      const game = await gameService.getGameById(shortId) ?? await gameService.getGameByShortId(shortId);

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

  const timeStr = game.startsAt.toLocaleString(toBcp47(locale), { dateStyle: "short", timeStyle: "short" });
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

  if (await gameService.getApprovedPlayersCount(game.id) >= 4) {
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
  const user = await getAuthenticatedUser(ctx);

  if (!user) return;

  await sendMainMenu(ctx, getLocale(user));
}

export async function handleCreateGame(ctx: BotContext) {
  const user = await getAuthenticatedUser(ctx);

  if (!user) return;

  await ctx.conversation.enter("createGame");
}

export { handleMyGames } from "./myGames.js";

export async function handleMyProfile(ctx: BotContext) {
  const user = await getAuthenticatedUser(ctx);

  if (!user) return;

  const locale = getLocale(user);
  const name = user.firstName ?? user.username ?? "-";
  const languageLabel = getLanguageLabel(user.language);
  const courtSideKey = getCourtSideTranslationKey(user.courtSide);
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
