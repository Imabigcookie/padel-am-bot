import { t, T } from "../../i18n/index.js";
import * as userService from "../../services/user.js";
import { sendMainMenu } from "../commands.js";
import type { BotContext } from "../../context.js";
import type { Locale } from "../../lib/locale.js";

export async function handleSettingsCallback(
  ctx: BotContext,
  data: string,
  locale: Locale
): Promise<boolean> {
  if (data === "change_lang") {
    await ctx.reply(t(locale, T.chooseLanguage), {
      reply_markup: {
        inline_keyboard: [
          [{ text: "English", callback_data: "setlang_en" }],
          [{ text: "Русский", callback_data: "setlang_ru" }],
          [{ text: "Հայերեն", callback_data: "setlang_hy" }],
        ],
      },
    });

    return true;
  }

  if (data.startsWith("setlang_")) {
    const newLocale = data.replace("setlang_", "") as Locale;

    if (newLocale !== "en" && newLocale !== "ru" && newLocale !== "hy") return false;

    const telegramId = String(ctx.from?.id);
    await userService.updateUserLanguage(telegramId, newLocale);
    await ctx.reply(t(newLocale, T.languageUpdated));
    await sendMainMenu(ctx, newLocale);

    return true;
  }

  return false;
}
