import { describe, it, expect } from "vitest";
import { parseScore, validateSetScores } from "./rating.js";

describe("parseScore", () => {
  it("parses single set", () => {
    expect(parseScore("6-4")).toEqual({ team1Sets: 1, team2Sets: 0 });
    expect(parseScore("4-6")).toEqual({ team1Sets: 0, team2Sets: 1 });
  });

  it("parses multiple sets with comma or space", () => {
    expect(parseScore("6-4, 6-3")).toEqual({ team1Sets: 2, team2Sets: 0 });
    expect(parseScore("6-4 6-3")).toEqual({ team1Sets: 2, team2Sets: 0 });
    expect(parseScore("6-4, 4-6, 6-2")).toEqual({ team1Sets: 2, team2Sets: 1 });
  });

  it("returns null for empty or invalid", () => {
    expect(parseScore("")).toBeNull();
    expect(parseScore("invalid")).toBeNull();
  });

  it("trims whitespace", () => {
    expect(parseScore("  6-4  ")).toEqual({ team1Sets: 1, team2Sets: 0 });
  });
});

describe("validateSetScores", () => {
  it("accepts valid sets", () => {
    expect(validateSetScores("6-4")).toBe(true);
    expect(validateSetScores("7-6")).toBe(true);
    expect(validateSetScores("6-0")).toBe(true);
    expect(validateSetScores("6-4, 6-3")).toBe(true);
  });

  it("rejects sets with no winner at 6", () => {
    expect(validateSetScores("5-5")).toBe(false);
    expect(validateSetScores("6-5")).toBe(false); // gap must be 2 unless 7-6
  });

  it("rejects 7-5 (7 requires opponent 6)", () => {
    expect(validateSetScores("7-5")).toBe(false);
  });

  it("accepts 7-6", () => {
    expect(validateSetScores("7-6")).toBe(true);
  });

  it("rejects invalid format", () => {
    expect(validateSetScores("")).toBe(false);
    expect(validateSetScores("x-y")).toBe(false);
  });
});
