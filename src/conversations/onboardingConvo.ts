import path from "node:path";
import { existsSync } from "node:fs";
import type { Conversation } from "@grammyjs/conversations";
import type { Context } from "grammy";
import { InputFile } from "grammy";
import { t, T } from "../i18n/index.js";
import { RATING_QUESTIONS, ratingFromAnswers, parseRatingInput } from "../lib/ratingQuestions.js";
import * as userService from "../services/user.js";
import type { BotContext } from "../context.js";
import type { Locale } from "../lib/locale.js";
import { sendMainMenu } from "../handlers/commands.js";

type Ctx = BotContext;

/** Wait for a callback whose data matches; otherwise reply and wait again. */
async function waitLangCallback(conversation: Conversation<Ctx, Context>): Promise<Locale> {
  const cbCtx = await conversation.waitFor("callback_query:data", {
    otherwise: (c) => c.reply("Please choose a language using the buttons."),
  });

  await cbCtx.answerCallbackQuery();
  const msg = cbCtx.callbackQuery?.message;

  if (msg && "message_id" in msg && cbCtx.chat?.id) {
    await cbCtx.api.editMessageReplyMarkup(cbCtx.chat.id, msg.message_id, {
      reply_markup: { inline_keyboard: [] },
    });
  }

  const data = cbCtx.callbackQuery?.data ?? "";

  if (data.startsWith("lang_")) {
    return data.replace("lang_", "") as Locale;
  }

  return waitLangCallback(conversation);
}

async function waitSideCallback(
  conversation: Conversation<Ctx, Context>
): Promise<"left" | "right" | "both"> {
  const cbCtx = await conversation.waitFor("callback_query:data", {
    otherwise: (c) => c.reply("Please choose court side using the buttons."),
  });

  await cbCtx.answerCallbackQuery();
  const msg = cbCtx.callbackQuery?.message;

  if (msg && "message_id" in msg && cbCtx.chat?.id) {
    await cbCtx.api.editMessageReplyMarkup(cbCtx.chat.id, msg.message_id, {
      reply_markup: { inline_keyboard: [] },
    });
  }

  const data = cbCtx.callbackQuery?.data ?? "";

  if (data === "side_left") {
    return "left";
  }

  if (data === "side_right") {
    return "right";
  }

  if (data === "side_both") {
    return "both";
  }

  return waitSideCallback(conversation);
}

async function waitRatingChoiceCallback(
  conversation: Conversation<Ctx, Context>
): Promise<"know" | "quiz"> {
  const cbCtx = await conversation.waitFor("callback_query:data", {
    otherwise: (c) => c.reply("Please choose an option."),
  });

  await cbCtx.answerCallbackQuery();
  const msg = cbCtx.callbackQuery?.message;

  if (msg && "message_id" in msg && cbCtx.chat?.id) {
    await cbCtx.api.editMessageReplyMarkup(cbCtx.chat.id, msg.message_id, {
      reply_markup: { inline_keyboard: [] },
    });
  }

  const data = cbCtx.callbackQuery?.data ?? "";

  if (data === "rating_know") {
    return "know";
  }

  if (data === "rating_quiz") {
    return "quiz";
  }

  return waitRatingChoiceCallback(conversation);
}

export async function onboardingConvo(conversation: Conversation<Ctx, Context>, ctx: Context) {
  const telegramId = String(ctx.from?.id ?? "");
  const username = ctx.from?.username;
  const firstName = ctx.from?.first_name ?? undefined;

  await ctx.reply(t("en", T.welcome));
  await ctx.reply(t("en", T.chooseLanguage), {
    reply_markup: {
      inline_keyboard: [
        [{ text: "English", callback_data: "lang_en" }],
        [{ text: "Русский", callback_data: "lang_ru" }],
        [{ text: "Հայերեն", callback_data: "lang_hy" }],
      ],
    },
  });

  const locale = await waitLangCallback(conversation);

  await ctx.reply(t(locale, T.chooseCourtSide), {
    reply_markup: {
      inline_keyboard: [
        [{ text: t(locale, T.courtSideLeft), callback_data: "side_left" }],
        [{ text: t(locale, T.courtSideRight), callback_data: "side_right" }],
        [{ text: t(locale, T.courtSideBoth), callback_data: "side_both" }],
      ],
    },
  });

  const courtSide = await waitSideCallback(conversation);

  const ratingIntroKeyboard = {
    inline_keyboard: [
      [{ text: t(locale, T.ratingKnow), callback_data: "rating_know" }],
      [{ text: t(locale, T.ratingQuestionnaire), callback_data: "rating_quiz" }],
    ],
  };
  const playtomicLevelsPath = path.join(process.cwd(), "assets", "playtomic-levels.png");

  if (existsSync(playtomicLevelsPath)) {
    await ctx.replyWithPhoto(new InputFile(playtomicLevelsPath), {
      caption: t(locale, T.ratingIntro),
      reply_markup: ratingIntroKeyboard,
    });
  } else {
    await ctx.reply(t(locale, T.ratingIntro), { reply_markup: ratingIntroKeyboard });
  }

  const choice = await waitRatingChoiceCallback(conversation);

  let rating: number;

  if (choice === "know") {
    await ctx.reply(t(locale, T.ratingEnter));
    const { message } = await conversation.waitFor("message:text", {
      otherwise: (c) => c.reply(t(locale, T.ratingInvalid)),
    });
    const parsed = parseRatingInput(message?.text?.trim() ?? "");

    if (parsed == null) {
      await ctx.reply(t(locale, T.ratingInvalid));

      return;
    }

    rating = parsed;
  } else {
    const answers: number[] = [];

    for (let i = 0; i < RATING_QUESTIONS.length; i++) {
      const q = RATING_QUESTIONS[i];
      const qText = locale === "ru" ? q.ru : locale === "hy" ? q.hy : q.en;
      const buttons = q.options.map((o, j) => ({
        text: locale === "ru" ? o.ru : locale === "hy" ? o.hy : o.en,
        callback_data: `q_${i}_${j}`,
      }));

      await ctx.reply(qText, {
        reply_markup: { inline_keyboard: buttons.map((b) => [b]) },
      });

      const qCtx = await conversation.waitFor("callback_query:data", {
        otherwise: (c) => c.reply("Please choose an option."),
      });

      await qCtx.answerCallbackQuery();
      const qMsg = qCtx.callbackQuery?.message;

      if (qMsg && "message_id" in qMsg && qCtx.chat?.id) {
        await qCtx.api.editMessageReplyMarkup(qCtx.chat.id, qMsg.message_id, {
          reply_markup: { inline_keyboard: [] },
        });
      }

      const data = qCtx.callbackQuery?.data ?? "";
      const match = data.match(/^q_(\d+)_(\d+)$/);

      if (match) {
        const optIdx = Number(match[2]);

        answers.push(q.options[optIdx].value);
      }
    }

    rating = ratingFromAnswers(answers);
  }

  await conversation.external(async () => {
    await userService.createUser({
      telegramId,
      username,
      firstName,
      language: locale,
      courtSide,
      rating,
    });

    return null;
  });

  await ctx.reply(t(locale, T.profileSaved));
  await conversation.external(async (c) => {
    await sendMainMenu(c as Ctx, locale);
  });
}
