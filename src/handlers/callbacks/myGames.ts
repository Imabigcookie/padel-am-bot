import * as myGames from "../myGames.js";
import * as userService from "../../services/user.js";
import { getLocale } from "../../lib/locale.js";
import type { BotContext } from "../../context.js";

export async function handleMyGamesCallback(
  ctx: BotContext,
  data: string,
): Promise<boolean> {
  if (data === "mygames_back") {
    await myGames.sendMyGamesGroupList(ctx);

    return true;
  }

  if (!data.startsWith("mygames_")) return false;

  const user = await userService.getUserByTelegramId(String(ctx.from?.id));

  if (!user) return false;

  const rest = data.replace("mygames_", "");
  const parts = rest.split("_");

  if (parts.length < 2) return false;

  const status = parts[0];
  const page = parseInt(parts[1] ?? "0", 10);

  if (status !== "created" && status !== "in_progress" && status !== "finished") return false;

  if (!Number.isFinite(page) || page < 0) return false;

  const userLocale = getLocale(user);
  await myGames.sendMyGamesPage(ctx, status as myGames.GroupStatus, page, user, userLocale);

  return true;
}
