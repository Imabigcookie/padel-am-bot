import { prisma } from "../db/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";

/**
 * Playtomic-style: rating 0-7, reliability 0-1 (higher = less volatility).
 * After a match: team1 (players A,B) vs team2 (players C,D).
 * We use an ELO-like update: expected score from average rating difference.
 */

const K_BASE = 0.2; // max change per set "point" when reliability=0
const RELIABILITY_FACTOR = 0.6; // higher reliability => smaller K

function toNum(d: Prisma.Decimal | number): number {
  return typeof d === "number" ? d : d.toNumber();
}

/**
 * Parse score string "6-4, 6-3" (team1's sets: games-team2 per set). Returns sets won by each team.
 */
export function parseScore(team1Score: string): { team1Sets: number; team2Sets: number } | null {
  const parts = team1Score.trim().split(/[\s,]+/).map((s) => s.split("-").map(Number));

  if (parts.length === 0) return null;

  let team1Sets = 0;
  let team2Sets = 0;
  for (const [a, b] of parts) {
    if (a == null || b == null) return null;

    if (a > b) team1Sets++;
    else team2Sets++;
  }

  return { team1Sets, team2Sets };
}

/**
 * Validate set scores: one side >= 6, gap >= 2 (or 7-6).
 */
export function validateSetScores(team1Score: string): boolean {
  const parts = team1Score.trim().split(/[\s,]+/).map((s) => s.split("-").map(Number));

  for (const [a, b] of parts) {
    if (a == null || b == null) return false;

    if (!Number.isFinite(a) || !Number.isFinite(b)) return false;

    const t1 = a;
    const t2 = b;

    if (t1 < 6 && t2 < 6) return false;

    if (Math.max(t1, t2) === 7) {
      if (Math.min(t1, t2) !== 6) return false;
    } else {
      if (Math.abs(t1 - t2) < 2) return false;
    }
  }

  return true;
}

/**
 * Expected "score" (0-1) for team with rating r1 against r2 (ELO-style).
 */
function expectedScore(r1: number, r2: number): number {
  const diff = r1 - r2;

  return 1 / (1 + Math.pow(10, -diff / 1.5)); // 1.5 = scale for 0-7 ratings
}

/**
 * Update rating: newRating = old + K * (actual - expected). K is reduced by reliability.
 */
function kFactor(reliability: number): number {
  return K_BASE * (1 - reliability * RELIABILITY_FACTOR);
}

export interface PlayerRatingInput {
  userId: string;
  rating: number;
  reliability: number;
  team: 1 | 2;
}

/**
 * Recalculate and persist new ratings for all 4 players.
 * team1 = [A, B], team2 = [C, D]. Each player's rating changes based on team result.
 */
export async function updateRatingsAfterMatch(
  gameId: string,
  team1PlayerIds: [string, string],
  team2PlayerIds: [string, string],
  team1Sets: number,
  team2Sets: number
): Promise<Map<string, number>> {
  const totalSets = team1Sets + team2Sets;
  const actualScoreTeam1 = totalSets > 0 ? team1Sets / totalSets : 0.5;

  const users = await prisma.user.findMany({
    where: {
      id: { in: [...team1PlayerIds, ...team2PlayerIds] },
    },
  });
  const byId = new Map(users.map((u) => [u.id, u]));

  const r1A = toNum(byId.get(team1PlayerIds[0])!.rating);
  const r1B = toNum(byId.get(team1PlayerIds[1])!.rating);
  const r2C = toNum(byId.get(team2PlayerIds[0])!.rating);
  const r2D = toNum(byId.get(team2PlayerIds[1])!.rating);
  const team1Avg = (r1A + r1B) / 2;
  const team2Avg = (r2C + r2D) / 2;
  const expectedTeam1 = expectedScore(team1Avg, team2Avg);

  const newRatings = new Map<string, number>();

  for (const uid of team1PlayerIds) {
    const u = byId.get(uid)!;
    const rel = toNum(u.reliability);
    const k = kFactor(rel);
    const change = k * (actualScoreTeam1 - expectedTeam1);
    const newR = Math.max(0, Math.min(7, toNum(u.rating) + change));
    newRatings.set(uid, Math.round(newR * 100) / 100);
  }
  for (const uid of team2PlayerIds) {
    const u = byId.get(uid)!;
    const rel = toNum(u.reliability);
    const k = kFactor(rel);
    const actualTeam2 = 1 - actualScoreTeam1;
    const expectedTeam2 = 1 - expectedTeam1;
    const change = k * (actualTeam2 - expectedTeam2);
    const newR = Math.max(0, Math.min(7, toNum(u.rating) + change));
    newRatings.set(uid, Math.round(newR * 100) / 100);
  }

  for (const [userId, rating] of newRatings) {
    const u = byId.get(userId)!;
    const newRel = Math.min(1, toNum(u.reliability) + 0.02); // slight reliability increase
    await prisma.user.update({
      where: { id: userId },
      data: {
        rating,
        reliability: newRel,
        gamesPlayed: { increment: 1 },
      },
    });
  }

  return newRatings;
}

/** Restore user ratings from game snapshot (for editing score). Decrements gamesPlayed so re-apply is correct. */
export async function restoreRatingsFromSnapshot(snapshot: Record<string, number>): Promise<void> {
  for (const [userId, rating] of Object.entries(snapshot)) {
    await prisma.user.update({
      where: { id: userId },
      data: { rating, gamesPlayed: { decrement: 1 } },
    });
  }
}
