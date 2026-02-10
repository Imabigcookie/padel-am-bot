import { t } from "../i18n/index.js";
import type { Locale } from "./locale.js";

export interface CourtLike {
  name: string;
  slug?: string | null;
}

const COURT_I18N_KEYS: Record<string, string> = {
  multi: "courtMulti",
  orange: "courtOrange",
  vardanyants: "courtVardanyants",
};

/** Localized court label for known locations (Multi, Orange, Vardanyants). */
export function getCourtLabel(court: CourtLike, locale: Locale): string {
  const slugOrName = (court.slug ?? court.name).toLowerCase().trim();
  const key = COURT_I18N_KEYS[slugOrName];

  if (key) {
    return t(locale, key);
  }

  return court.name;
}

