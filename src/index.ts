import "dotenv/config";
import { createBot } from "./bot.js";
import { prisma } from "./db/prisma.js";
import { startReminderJob } from "./jobs/reminders.js";

const token = process.env.BOT_TOKEN;

if (!token) {
  console.error("Missing BOT_TOKEN");
  process.exit(1);
}

const bot = createBot(token);

bot.catch((err) => {
  console.error("Bot error:", err);
});

async function main() {
  await prisma.$connect();
  console.log("Database connected.");

  startReminderJob(bot.api);

  await bot.start({
    onStart: (me) => {
      console.log(`Bot @${me.username} is running (long polling).`);
    },
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
