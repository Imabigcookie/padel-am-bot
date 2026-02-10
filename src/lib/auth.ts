import { t, T } from "../i18n/index.js";
import * as userService from "../services/user.js";
import type { BotContext } from "../context.js";

/** Get user by telegram id; if missing, reply with noAccount and return null. */
export async function getAuthenticatedUser(ctx: BotContext) {
  const user = await userService.getUserByTelegramId(String(ctx.from?.id ?? ""));

  if (!user) {
    await ctx.reply(t("en", T.noAccount));

    return null;
  }

  return user;
}
