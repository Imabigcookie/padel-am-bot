import { describe, it, expect } from "vitest";
import {
  ratingFromAnswers,
  parseRatingInput,
  RATING_MIN,
  RATING_MAX,
  RATING_QUESTIONS,
} from "./ratingQuestions.js";

describe("ratingFromAnswers", () => {
  it("returns 2 for empty answers", () => {
    expect(ratingFromAnswers([])).toBe(2);
  });

  it("averages and clamps to 0-7 to 2 decimal places", () => {
    expect(ratingFromAnswers([2, 4])).toBe(3);
    expect(ratingFromAnswers([1, 1, 1])).toBe(1);
    expect(ratingFromAnswers([6, 6, 6])).toBe(6);
    expect(ratingFromAnswers([0.5, 4])).toBe(2.25);
  });

  it("clamps to max 7", () => {
    expect(ratingFromAnswers([7, 7, 7])).toBe(7);
  });

  it("clamps to min 0", () => {
    expect(ratingFromAnswers([0, 0])).toBe(0);
  });
});

describe("parseRatingInput", () => {
  it("parses valid numbers", () => {
    expect(parseRatingInput("3.5")).toBe(3.5);
    expect(parseRatingInput("0")).toBe(0);
    expect(parseRatingInput("7")).toBe(7);
    expect(parseRatingInput("4")).toBe(4);
  });

  it("accepts comma as decimal separator", () => {
    expect(parseRatingInput("3,5")).toBe(3.5);
  });

  it("rounds to 2 decimal places", () => {
    expect(parseRatingInput("3.234")).toBe(3.23);
    expect(parseRatingInput("3.237")).toBe(3.24);
  });

  it("returns null for out of range", () => {
    expect(parseRatingInput("-1")).toBeNull();
    expect(parseRatingInput("8")).toBeNull();
  });

  it("returns null for non-numbers", () => {
    expect(parseRatingInput("")).toBeNull();
    expect(parseRatingInput("abc")).toBeNull();
  });
});

describe("RATING_QUESTIONS", () => {
  it("has three questions", () => {
    expect(RATING_QUESTIONS).toHaveLength(3);
  });

  it("each question has en, ru, hy and options with value", () => {
    for (const q of RATING_QUESTIONS) {
      expect(q.en).toBeDefined();
      expect(q.ru).toBeDefined();
      expect(q.hy).toBeDefined();
      expect(Array.isArray(q.options)).toBe(true);
      for (const opt of q.options) {
        expect(typeof opt.value).toBe("number");
      }
    }
  });
});

describe("constants", () => {
  it("RATING_MIN and RATING_MAX are 0 and 7", () => {
    expect(RATING_MIN).toBe(0);
    expect(RATING_MAX).toBe(7);
  });
});
