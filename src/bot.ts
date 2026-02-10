import { Bot, session, type BotConfig } from "grammy";
import { conversations, createConversation } from "@grammyjs/conversations";
import { getInitialSession } from "./bot/session.js";
import type { BotContext } from "./context.js";
import { onboardingConvo } from "./conversations/onboardingConvo.js";
import { createGameConvo } from "./conversations/createGameConvo.js";
import * as commands from "./handlers/commands.js";
import * as callbacks from "./handlers/callbacks/index.js";
import * as messages from "./handlers/messages.js";
import { getMenuAction } from "./lib/menu.js";


function getSessionKey(ctx: { from?: { id: number }; chat?: { id: number } }): string | undefined {
  const id = ctx.from?.id ?? ctx.chat?.id;

  return id ? String(id) : undefined;
}

export function createBot(token: string, config?: BotConfig<BotContext>) {
  const bot = new Bot<BotContext>(token, config);

  bot.use(
    session({
      initial: getInitialSession,
      getSessionKey: (ctx) => getSessionKey(ctx),
    })
  );

  bot.use(conversations());
  bot.use(createConversation(onboardingConvo, "onboarding"));
  bot.use(createConversation(createGameConvo, "createGame"));

  bot.command("start", (ctx) => commands.handleStart(ctx as commands.BotContext));
  bot.command("menu", (ctx) => commands.handleMenu(ctx as commands.BotContext));

  bot.on("callback_query:data", (ctx) => callbacks.handleCallbacks(ctx as commands.BotContext));

  bot.on("message:text", async (ctx) => {
    const c = ctx as commands.BotContext;

    // First, handle special text flows (score input, onboarding rating, etc.)
    await messages.handleTextMessage(c);

    // Then, if this text matches a main menu button, route to the corresponding handler.
    const text = ctx.message.text?.trim();
    const action = text ? getMenuAction(text) : null;

    if (!action) return;

    if (action === "createGame") {
      return commands.handleCreateGame(c);
    }

    if (action === "myGames") {
      return commands.handleMyGames(c);
    }

    if (action === "myProfile") {
      return commands.handleMyProfile(c);
    }
  });

  return bot;
}
