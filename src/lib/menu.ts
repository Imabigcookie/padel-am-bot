import { t, T } from "../i18n/index.js";
import { LOCALES } from "./locale.js";

export type MenuAction = "createGame" | "myGames" | "myProfile";

/** Which menu action the text corresponds to, or null. */
export function getMenuAction(text: string): MenuAction | null {
  for (const locale of LOCALES) {
    if (text === t(locale, T.createGame)) return "createGame";

    if (text === t(locale, T.myGames)) return "myGames";

    if (text === t(locale, T.myProfile)) return "myProfile";
  }

  return null;
}

