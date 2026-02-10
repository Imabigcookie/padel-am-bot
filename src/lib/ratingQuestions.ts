/**
 * Playtomic-style 0–7 level.
 * Questions to infer initial rating when user doesn't know it.
 */

export interface RatingQuestion {
  id: string;
  en: string;
  ru: string;
  hy: string;
  options: { value: number; en: string; ru: string; hy: string }[];
}

// Short questionnaire: experience + frequency + technique → rough level
export const RATING_QUESTIONS: RatingQuestion[] = [
  {
    id: "experience",
    en: "How long have you been playing padel?",
    ru: "Как давно вы играете в падель?",
    hy: "Որքան ժամանակ է ձեր պադել խաղալը?",
    options: [
      { value: 0.5, en: "Less than 6 months", ru: "Меньше 6 месяцев", hy: "6 ամսից պակաս" },
      { value: 1, en: "6–12 months", ru: "6–12 месяцев", hy: "6–12 ամիս" },
      { value: 2, en: "1–2 years", ru: "1–2 года", hy: "1–2 տարի" },
      { value: 3.5, en: "2+ years", ru: "Более 2 лет", hy: "2+ տարի" },
    ],
  },
  {
    id: "frequency",
    en: "How often do you play per month?",
    ru: "Как часто играете в месяц?",
    hy: "Քանի՞ անգամ ամսում եք խաղում:",
    options: [
      { value: 0.5, en: "1–2 times", ru: "1–2 раза", hy: "1–2 անգամ" },
      { value: 1.5, en: "3–5 times", ru: "3–5 раз", hy: "3–5 անգամ" },
      { value: 2.5, en: "6–10 times", ru: "6–10 раз", hy: "6–10 անգամ" },
      { value: 4, en: "10+ times", ru: "Более 10 раз", hy: "10+ անգամ" },
    ],
  },
  {
    id: "level",
    en: "How would you describe your level?",
    ru: "Как бы вы описали свой уровень?",
    hy: "Ինչպե՞ս կնկարագրեք ձեր մակարդակը:",
    options: [
      { value: 1, en: "Beginner – learning basics", ru: "Новичок, учу основы", hy: "Սկսնակ – սովորում եմ հիմունքները" },
      { value: 2.5, en: "Can rally and return consistently", ru: "Могу стабильно обмениваться ударами", hy: "Կարող եմ կայուն ռալի և վերադարձ" },
      { value: 4, en: "Intermediate – most strokes, some tactics", ru: "Средний – большинство ударов, тактика", hy: "Միջին – շատ հարվածներ, տակտիկա" },
      { value: 5.5, en: "Advanced – technique and tactics", ru: "Продвинутый – техника и тактика", hy: "Ընդ advance – տեխնիկա և տակտիկա" },
    ],
  },
];

/**
 * Compute initial rating from question answers (average of option values, clamped 0–7).
 */
export function ratingFromAnswers(answers: number[]): number {
  if (answers.length === 0) return 2;

  const sum = answers.reduce((a, b) => a + b, 0);
  const raw = sum / answers.length;
  const clamped = Math.max(0, Math.min(7, raw));

  return Math.round(clamped * 100) / 100;
}

export const RATING_MIN = 0;
export const RATING_MAX = 7;

export function parseRatingInput(text: string): number | null {
  const n = parseFloat(text.replace(",", "."));

  if (Number.isNaN(n)) return null;

  if (n < RATING_MIN || n > RATING_MAX) return null;

  return Math.round(n * 100) / 100;
}
