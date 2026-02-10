import type { Court } from "../generated/prisma/enums.js";
import { prisma } from "../db/prisma.js";
import { COURTS } from "../lib/courts.js";

/** All courts (enum values in display order). */
export function getCourts(): Court[] {
  return COURTS;
}

export async function createGame(params: {
  court: Court;
  creatorId: string;
  startsAt: Date;
  durationMinutes: number;
}) {
  return prisma.game.create({
    data: {
      ...params,
      status: "created",
    },
    include: {
      creator: true,
      players: { include: { user: true } },
    },
  });
}

export async function getGameById(id: string) {
  return prisma.game.findUnique({
    where: { id },
    include: {
      creator: true,
      players: { include: { user: true } },
    },
  });
}

export async function getGameByShortId(shortId: string) {
  // We'll use first 8 chars of cuid as short link
  const games = await prisma.game.findMany({
    where: { id: { startsWith: shortId } },
    include: { creator: true, players: { include: { user: true } } },
    take: 1,
  });

  return games[0] ?? null;
}

export async function addPlayerToGame(gameId: string, userId: string, status: "pending" | "approved" = "pending", role: "owner" | "player" = "player") {
  return prisma.gamePlayer.create({
    data: { gameId, userId, status, role },
    include: { user: true, game: { include: { creator: true } } },
  });
}

export async function getApprovedPlayersCount(gameId: string) {
  return prisma.gamePlayer.count({
    where: { gameId, status: "approved" },
  });
}

export async function updateGamePlayerStatus(gamePlayerId: string, status: "approved" | "rejected") {
  return prisma.gamePlayer.update({
    where: { id: gamePlayerId },
    data: { status },
    include: { user: true, game: { include: { players: { include: { user: true } } } } },
  });
}

export async function getGamesWhereUserParticipates(userId: string) {
  return prisma.game.findMany({
    where: {
      players: {
        some: { userId, status: "approved" },
      },
    },
    include: { creator: true, players: { include: { user: true } } },
    orderBy: { startsAt: "desc" },
  });
}

/** Score string is team1's sets e.g. "6-4, 6-3". snapshot = ratings before match (for edit support). */
export async function setGameScore(gameId: string, team1Score: string, ratingSnapshot?: Record<string, number>) {
  const parts = team1Score.trim().split(/[\s,]+/).map((s) => s.split("-").map(Number));
  const team2Score = parts.map(([a, b]) => (a != null && b != null ? `${b}-${a}` : "")).filter(Boolean).join(", ");
  const data: { team1Score: string; team2Score: string; status: string; ratingSnapshot?: Record<string, number> } = {
    team1Score,
    team2Score,
    status: "finished",
  };

  if (ratingSnapshot) data.ratingSnapshot = ratingSnapshot;

  return prisma.game.update({
    where: { id: gameId },
    data,
    include: { players: { include: { user: true } } },
  });
}

export async function setGameFinishedNoScore(gameId: string) {
  return prisma.game.update({
    where: { id: gameId },
    data: { status: "finished" },
    include: { players: { include: { user: true } } },
  });
}

export async function getGamePlayerByGameAndUser(gameId: string, userId: string) {
  return prisma.gamePlayer.findUnique({
    where: { gameId_userId: { gameId, userId } },
    include: { game: true, user: true },
  });
}

export async function getPendingJoinRequests(gameId: string) {
  return prisma.gamePlayer.findMany({
    where: { gameId, status: "pending" },
    include: { user: true },
  });
}

export async function isGameCreator(gameId: string, userId: string) {
  const g = await prisma.game.findFirst({
    where: { id: gameId, creatorId: userId },
  });

  return !!g;
}

/** Delete a game (only non-finished). Caller must verify user is creator. */
export async function deleteGame(gameId: string) {
  await prisma.game.delete({
    where: { id: gameId },
  });
}

export async function getApprovedPlayerIds(gameId: string): Promise<string[]> {
  const players = await prisma.gamePlayer.findMany({
    where: { gameId, status: "approved" },
    select: { userId: true },
  });

  return players.map((p) => p.userId);
}

const gameWithPlayersInclude = { creator: true, players: { include: { user: true } } } as const;

/** Non-finished games starting in ~24h (23–25h window) that haven't had 24h reminder. */
export async function getGamesForUpcomingReminder24h(now: Date) {
  const from = new Date(now.getTime() + 23 * 60 * 60 * 1000);
  const to = new Date(now.getTime() + 25 * 60 * 60 * 1000);

  return prisma.game.findMany({
    where: {
      status: { not: "finished" },
      startsAt: { gte: from, lte: to },
      reminderUpcoming24hSentAt: null,
    },
    include: gameWithPlayersInclude,
  });
}

/** Non-finished games starting in ~1h (50–70 min) that haven't had 1h reminder. */
export async function getGamesForUpcomingReminder1h(now: Date) {
  const from = new Date(now.getTime() + 50 * 60 * 1000);
  const to = new Date(now.getTime() + 70 * 60 * 1000);

  return prisma.game.findMany({
    where: {
      status: { not: "finished" },
      startsAt: { gte: from, lte: to },
      reminderUpcoming1hSentAt: null,
    },
    include: gameWithPlayersInclude,
  });
}

/** Non-finished games where start + 1h has passed and owner hasn't been reminded yet. */
export async function getGamesForOwnerCloseReminder1h(now: Date) {
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

  return prisma.game.findMany({
    where: {
      status: { not: "finished" },
      startsAt: { lt: oneHourAgo },
      reminderClose1hSentAt: null,
    },
    include: gameWithPlayersInclude,
  });
}

/** Non-finished games where we already sent 1h reminder and last daily was >24h ago (or never). */
export async function getGamesForOwnerCloseReminderDaily(now: Date) {
  const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  return prisma.game.findMany({
    where: {
      status: { not: "finished" },
      reminderClose1hSentAt: { not: null },
      OR: [{ lastCloseReminderSentAt: null }, { lastCloseReminderSentAt: { lt: dayAgo } }],
    },
    include: gameWithPlayersInclude,
  });
}

export async function markReminderUpcoming24hSent(gameId: string) {
  await prisma.game.update({ where: { id: gameId }, data: { reminderUpcoming24hSentAt: new Date() } });
}

export async function markReminderUpcoming1hSent(gameId: string) {
  await prisma.game.update({ where: { id: gameId }, data: { reminderUpcoming1hSentAt: new Date() } });
}

export async function markReminderClose1hSent(gameId: string) {
  await prisma.game.update({ where: { id: gameId }, data: { reminderClose1hSentAt: new Date() } });
}

export async function markLastCloseReminderSent(gameId: string) {
  await prisma.game.update({ where: { id: gameId }, data: { lastCloseReminderSentAt: new Date() } });
}
