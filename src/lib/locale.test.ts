import { describe, it, expect } from "vitest";
import { LOCALES, toBcp47, getLocale } from "./locale.js";

describe("LOCALES", () => {
  it("includes en, ru, hy", () => {
    expect(LOCALES).toContain("en");
    expect(LOCALES).toContain("ru");
    expect(LOCALES).toContain("hy");
    expect(LOCALES).toHaveLength(3);
  });
});

describe("toBcp47", () => {
  it("maps locale to BCP 47 tag", () => {
    expect(toBcp47("en")).toBe("en-US");
    expect(toBcp47("ru")).toBe("ru-RU");
    expect(toBcp47("hy")).toBe("hy-AM");
  });
});

describe("getLocale", () => {
  it("returns language when en, ru, or hy", () => {
    expect(getLocale({ language: "en" })).toBe("en");
    expect(getLocale({ language: "ru" })).toBe("ru");
    expect(getLocale({ language: "hy" })).toBe("hy");
  });

  it("returns en for missing or invalid language", () => {
    expect(getLocale(undefined)).toBe("en");
    expect(getLocale(null)).toBe("en");
    expect(getLocale({})).toBe("en");
    expect(getLocale({ language: "fr" })).toBe("en");
  });
});
