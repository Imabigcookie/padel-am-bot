import { describe, it, expect } from "vitest";
import { COURTS, getCourtLabel } from "./courts.js";

describe("COURTS", () => {
  it("has three courts in display order", () => {
    expect(COURTS).toEqual(["multi", "orange", "vardanyants"]);
  });

  it("only includes valid Court enum values", () => {
    const valid = ["multi", "orange", "vardanyants"];
    for (const c of COURTS) {
      expect(valid).toContain(c);
    }
  });
});

describe("getCourtLabel", () => {
  it("returns localized label for each court in en", () => {
    expect(getCourtLabel("multi", "en")).toBe("Multi");
    expect(getCourtLabel("orange", "en")).toBe("Orange");
    expect(getCourtLabel("vardanyants", "en")).toBe("Vardanyants");
  });

  it("returns localized label for each court in ru", () => {
    expect(getCourtLabel("multi", "ru")).toBe("Мульти");
    expect(getCourtLabel("orange", "ru")).toBe("Оранж");
    expect(getCourtLabel("vardanyants", "ru")).toBe("Варданянц");
  });

  it("returns localized label for each court in hy", () => {
    expect(getCourtLabel("multi", "hy")).toBe("Մուլտի");
    expect(getCourtLabel("orange", "hy")).toBe("Օրանժ");
    expect(getCourtLabel("vardanyants", "hy")).toBe("Վարդանյանց");
  });
});
