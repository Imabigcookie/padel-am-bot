import { prisma } from "../db/prisma.js";

export async function getCourts() {
  return prisma.court.findMany({ orderBy: { order: "asc" } });
}

export async function createGame(params: {
  courtId: string;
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
      court: true,
      creator: true,
      players: { include: { user: true } },
    },
  });
}

export async function getGameById(id: string) {
  return prisma.game.findUnique({
    where: { id },
    include: {
      court: true,
      creator: true,
      players: { include: { user: true } },
    },
  });
}

export async function getGameByShortId(shortId: string) {
  // We'll use first 8 chars of cuid as short link
  const games = await prisma.game.findMany({
    where: { id: { startsWith: shortId } },
    include: { court: true, creator: true, players: { include: { user: true } } },
    take: 1,
  });

  return games[0] ?? null;
}

export async function addPlayerToGame(gameId: string, userId: string, status: "pending" | "approved" = "pending", role: "owner" | "player" = "player") {
  return prisma.gamePlayer.create({
    data: { gameId, userId, status, role },
    include: { user: true, game: { include: { court: true, creator: true } } },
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
    include: { user: true, game: { include: { court: true, players: { include: { user: true } } } } },
  });
}

export async function getGamesByCreator(creatorId: string) {
  return prisma.game.findMany({
    where: { creatorId },
    include: { court: true, players: { include: { user: true } } },
    orderBy: { startsAt: "desc" },
  });
}

export async function getGamesWhereUserParticipates(userId: string) {
  return prisma.game.findMany({
    where: {
      players: {
        some: { userId, status: "approved" },
      },
    },
    include: { court: true, creator: true, players: { include: { user: true } } },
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
    include: { court: true, players: { include: { user: true } } },
  });
}

export async function setGameFinishedNoScore(gameId: string) {
  return prisma.game.update({
    where: { id: gameId },
    data: { status: "finished" },
    include: { court: true, players: { include: { user: true } } },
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
