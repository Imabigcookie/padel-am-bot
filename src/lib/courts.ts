import { t } from "../i18n/index.js";
import type { Locale } from "./locale.js";
import type { Court } from "../generated/prisma/enums.js";

/** Court enum values in display order. */
export const COURTS: Court[] = ["multi", "orange", "vardanyants"];

const COURT_I18N_KEYS: Record<Court, string> = {
  multi: "courtMulti",
  orange: "courtOrange",
  vardanyants: "courtVardanyants",
};

/** Localized court label for Court enum (Multi, Orange, Vardanyants). */
export function getCourtLabel(court: Court, locale: Locale): string {
  return t(locale, COURT_I18N_KEYS[court]);
}
