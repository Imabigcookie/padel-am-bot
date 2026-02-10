import { describe, it, expect } from "vitest";
import { t, T } from "./index.js";

describe("t", () => {
  it("returns message for locale and key", () => {
    expect(t("en", T.menu)).toBe("Menu");
    expect(t("ru", T.menu)).toBe("Меню");
    expect(t("hy", T.menu)).toBe("Մենյու");
  });

  it("falls back to en for missing key", () => {
    expect(t("en", "nonexistent")).toBe("nonexistent");
  });

  it("interpolates params", () => {
    expect(t("en", T.gameDetails, { court: "Court 1", duration: "60", time: "10:00" })).toContain("Court 1");
    expect(t("en", T.gameDetails, { court: "Court 1", duration: "60", time: "10:00" })).toContain("60");
    expect(t("en", T.gameDetails, { court: "Court 1", duration: "60", time: "10:00" })).toContain("10:00");
  });

  it("handles number params", () => {
    expect(t("en", T.yourNewRating, { rating: 4.5 })).toContain("4.5");
  });
});
