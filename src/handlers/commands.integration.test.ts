import { describe, it, expect, vi, beforeEach } from "vitest";
import * as userService from "../services/user.js";
import * as gameService from "../services/game.js";

vi.mock("../services/user.js");
vi.mock("../services/game.js");

import * as commands from "./commands.js";

function mockCtx(overrides: Partial<commands.BotContext> = {}) {
  const reply = vi.fn().mockResolvedValue(undefined);
  const enter = vi.fn().mockResolvedValue(undefined);

  return {
    from: { id: 123, username: "test", first_name: "Test" },
    match: undefined as string | undefined,
    reply,
    conversation: { enter: enter },
    session: {},
    api: {},
    ...overrides,
  } as unknown as commands.BotContext;
}

describe("commands integration", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe("handleStart", () => {
    it("enters onboarding when user does not exist", async () => {
      vi.mocked(userService.getOrCreateUser).mockResolvedValue(null);
      const ctx = mockCtx();

      await commands.handleStart(ctx);

      expect(userService.getOrCreateUser).toHaveBeenCalledWith("123");
      expect(ctx.conversation.enter).toHaveBeenCalledWith("onboarding");
      expect(ctx.reply).not.toHaveBeenCalled();
    });

    it("replies welcomeBack and sends menu when user exists", async () => {
      vi.mocked(userService.getOrCreateUser).mockResolvedValue({
        id: "u1",
        telegramId: "123",
        language: "en",
        courtSide: "left",
        rating: 2.5,
        username: null,
        firstName: "Test",
        gamesPlayed: 0,
        reliability: 0.5,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as Awaited<ReturnType<typeof userService.getOrCreateUser>>);
      const ctx = mockCtx();

      await commands.handleStart(ctx);

      expect(ctx.reply).toHaveBeenCalledTimes(2);
      expect(ctx.reply).toHaveBeenNthCalledWith(1, "Welcome back!");
      expect(ctx.reply).toHaveBeenNthCalledWith(
        2,
        "Menu",
        expect.objectContaining({ reply_markup: expect.any(Object) })
      );
    });
  });

  describe("handleMenu", () => {
    it("replies noAccount when user does not exist", async () => {
      vi.mocked(userService.getUserByTelegramId).mockResolvedValue(null);
      const ctx = mockCtx();

      await commands.handleMenu(ctx);

      expect(ctx.reply).toHaveBeenCalledWith("Please complete onboarding first (send /start).");
    });

    it("sends main menu when user exists", async () => {
      vi.mocked(userService.getUserByTelegramId).mockResolvedValue({
        id: "u1",
        language: "en",
        courtSide: "left",
        rating: 2.5,
        firstName: "Test",
        username: null,
        gamesPlayed: 0,
        telegramId: "123",
        reliability: 0.5,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as Awaited<ReturnType<typeof userService.getUserByTelegramId>>);
      const ctx = mockCtx();

      await commands.handleMenu(ctx);

      expect(ctx.reply).toHaveBeenCalledWith("Menu", expect.any(Object));
    });
  });

  describe("handleCreateGame", () => {
    it("replies noAccount when user does not exist", async () => {
      vi.mocked(userService.getUserByTelegramId).mockResolvedValue(null);
      const ctx = mockCtx();

      await commands.handleCreateGame(ctx);

      expect(ctx.reply).toHaveBeenCalledWith("Please complete onboarding first (send /start).");
      expect(ctx.conversation.enter).not.toHaveBeenCalled();
    });

    it("enters createGame conversation when user exists", async () => {
      vi.mocked(userService.getUserByTelegramId).mockResolvedValue({
        id: "u1",
        language: "en",
        courtSide: "left",
        rating: 2.5,
        firstName: "Test",
        username: null,
        gamesPlayed: 0,
        telegramId: "123",
        reliability: 0.5,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as Awaited<ReturnType<typeof userService.getUserByTelegramId>>);
      const ctx = mockCtx();

      await commands.handleCreateGame(ctx);

      expect(ctx.conversation.enter).toHaveBeenCalledWith("createGame");
    });
  });

  describe("handleMyGames", () => {
    it("replies noAccount when user does not exist", async () => {
      vi.mocked(userService.getUserByTelegramId).mockResolvedValue(null);
      const ctx = mockCtx();

      await commands.handleMyGames(ctx);

      expect(ctx.reply).toHaveBeenCalledWith("Please complete onboarding first (send /start).");
    });

    it("replies noGames when user has no games", async () => {
      vi.mocked(userService.getUserByTelegramId).mockResolvedValue({
        id: "u1",
        language: "en",
        courtSide: "left",
        rating: 2.5,
        firstName: "Test",
        username: null,
        gamesPlayed: 0,
        telegramId: "123",
        reliability: 0.5,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as Awaited<ReturnType<typeof userService.getUserByTelegramId>>);
      vi.mocked(gameService.getGamesWhereUserParticipates).mockResolvedValue([]);
      const ctx = mockCtx();

      await commands.handleMyGames(ctx);

      expect(ctx.reply).toHaveBeenCalledWith("No games yet.");
    });
  });

  describe("handleMyProfile", () => {
    it("replies noAccount when user does not exist", async () => {
      vi.mocked(userService.getUserByTelegramId).mockResolvedValue(null);
      const ctx = mockCtx();

      await commands.handleMyProfile(ctx);

      expect(ctx.reply).toHaveBeenCalledWith("Please complete onboarding first (send /start).");
    });

    it("replies with profile info when user exists", async () => {
      vi.mocked(userService.getUserByTelegramId).mockResolvedValue({
        id: "u1",
        language: "en",
        courtSide: "left",
        rating: 3.5,
        firstName: "Alice",
        username: "alice",
        gamesPlayed: 10,
        telegramId: "123",
        reliability: 0.6,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as Awaited<ReturnType<typeof userService.getUserByTelegramId>>);
      const ctx = mockCtx();

      await commands.handleMyProfile(ctx);

      expect(ctx.reply).toHaveBeenCalledTimes(1);
      const [text] = ctx.reply.mock.calls[0] as [string];
      expect(text).toContain("Alice");
      expect(text).toContain("3.5");
      expect(text).toContain("10");
      expect(text).toContain("English");
      expect(text).toContain("Left");
    });
  });
});
