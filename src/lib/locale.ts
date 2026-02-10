import type { Locale } from "../i18n/keys.js";

export const LOCALES: Locale[] = ["en", "ru", "hy"];

const BCP47: Record<Locale, string> = {
  en: "en-US",
  ru: "ru-RU",
  hy: "hy-AM",
};

/** BCP 47 locale for Intl (e.g. toLocaleString). */
export function toBcp47(locale: Locale): string {
  return BCP47[locale] ?? "en-US";
}

/** Get locale from user/session (object with language) or null; default "en". */
export function getLocale(
  source: { language?: string } | undefined | null
): Locale {
  const lang = source?.language;

  if (lang === "en" || lang === "ru" || lang === "hy") return lang;

  return "en";
}

export type { Locale };
