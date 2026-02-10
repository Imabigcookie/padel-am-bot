import type { Locale } from "./keys.js";
import en from "./en.js";
import ru from "./ru.js";
import hy from "./hy.js";

const messages: Record<Locale, Record<string, string>> = {
  en,
  ru,
  hy,
};

export function t(
  locale: Locale,
  key: string,
  params?: Record<string, string | number>
): string {
  const text = messages[locale]?.[key] ?? messages.en[key] ?? key;

  if (!params) return text;

  return Object.entries(params).reduce(
    (acc, [k, v]) => acc.replace(new RegExp(`\\{${k}\\}`, "g"), String(v)),
    text
  );
}

export type { Locale };
export { T } from "./keys.js";
