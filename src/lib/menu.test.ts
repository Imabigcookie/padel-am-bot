import { describe, it, expect } from "vitest";
import { getMenuAction } from "./menu.js";

describe("getMenuAction", () => {
  it("returns createGame for Create game / Создать игру / Ստեղծել խաղ", () => {
    expect(getMenuAction("Create game")).toBe("createGame");
    expect(getMenuAction("Создать игру")).toBe("createGame");
    expect(getMenuAction("Ստեղծել խաղ")).toBe("createGame");
  });

  it("returns myGames for My games / Мои игры / Իմ խաղերը", () => {
    expect(getMenuAction("My games")).toBe("myGames");
    expect(getMenuAction("Мои игры")).toBe("myGames");
    expect(getMenuAction("Իմ խաղերը")).toBe("myGames");
  });

  it("returns myProfile for My profile / Мой профиль / Իմ պրոֆիլը", () => {
    expect(getMenuAction("My profile")).toBe("myProfile");
    expect(getMenuAction("Мой профиль")).toBe("myProfile");
    expect(getMenuAction("Իմ պրոֆիլը")).toBe("myProfile");
  });

  it("returns null for unknown text", () => {
    expect(getMenuAction("random")).toBeNull();
    expect(getMenuAction("")).toBeNull();
    expect(getMenuAction("Create")).toBeNull();
  });
});
