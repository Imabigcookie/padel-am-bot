import type { Context } from "grammy";
import type { SessionFlavor } from "grammy";
import type { ConversationFlavor } from "@grammyjs/conversations";
import type { SessionData } from "./bot/session.js";

export type BotContext = Context & SessionFlavor<SessionData> & ConversationFlavor<Context>;
