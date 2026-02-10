import { describe, it, expect, vi } from "vitest";

vi.mock("../db/prisma.js", () => ({
  prisma: {
    user: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
    game: { findUnique: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
    gamePlayer: { findUnique: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn(), count: vi.fn() },
    $connect: vi.fn(),
    $disconnect: vi.fn(),
  },
}));

vi.mock("../bot/config.js", () => ({ getBotUsername: vi.fn().mockResolvedValue("TestBot") }));

describe("bot e2e", () => {
  it("creates bot with token and optional config", async () => {
    const { createBot } = await import("../bot.js");

    const bot = createBot("fake-token", {
      botInfo: { id: 1, is_bot: true, first_name: "TestBot", username: "TestBot", can_join_groups: true, can_read_all_group_messages: true, supports_inline_queries: true, can_connect_to_business: true, has_main_web_app: true },
    });

    expect(bot).toBeDefined();
    expect(typeof bot.handleUpdate).toBe("function");
    expect(bot.botInfo).toEqual({ id: 1, is_bot: true, first_name: "TestBot", username: "TestBot", can_join_groups: true, can_read_all_group_messages: true, supports_inline_queries: true, can_connect_to_business: true, has_main_web_app: true });
  });
});
