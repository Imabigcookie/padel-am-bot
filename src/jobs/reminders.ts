import type { Api } from "grammy";
import * as gameService from "../services/game.js";
import * as notifications from "../services/notifications.js";

const INTERVAL_MS = 15 * 60 * 1000; // 15 minutes

export function startReminderJob(api: Api) {
  async function run() {
    const now = new Date();

    const [upcoming24h, upcoming1h, close1h, closeDaily] = await Promise.all([
      gameService.getGamesForUpcomingReminder24h(now),
      gameService.getGamesForUpcomingReminder1h(now),
      gameService.getGamesForOwnerCloseReminder1h(now),
      gameService.getGamesForOwnerCloseReminderDaily(now),
    ]);

    for (const game of upcoming24h) {
      await notifications.notifyUpcomingReminder(api, game, "reminderUpcoming24h");
      await gameService.markReminderUpcoming24hSent(game.id);
    }
    for (const game of upcoming1h) {
      await notifications.notifyUpcomingReminder(api, game, "reminderUpcoming1h");
      await gameService.markReminderUpcoming1hSent(game.id);
    }
    for (const game of close1h) {
      await notifications.notifyOwnerCloseReminder(api, game);
      await gameService.markReminderClose1hSent(game.id);
    }
    for (const game of closeDaily) {
      await notifications.notifyOwnerCloseReminder(api, game);
      await gameService.markLastCloseReminderSent(game.id);
    }
  }

  run().catch((e) => console.error("Reminder job error:", e));
  setInterval(() => run().catch((e) => console.error("Reminder job error:", e)), INTERVAL_MS);
}
