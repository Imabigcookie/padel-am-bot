import { prisma } from "../db/prisma.js";
import type { Locale } from "../i18n/keys.js";

export interface CreateUserInput {
  telegramId: string;
  username?: string | null;
  firstName?: string | null;
  language: Locale;
  courtSide: "left" | "right" | "both";
  rating: number;
}

export async function getOrCreateUser(telegramId: string) {
  const user = await prisma.user.findUnique({
    where: { telegramId },
  });

  return user;
}

export async function createUser(input: CreateUserInput) {
  return prisma.user.create({
    data: {
      telegramId: input.telegramId,
      username: input.username ?? undefined,
      firstName: input.firstName ?? undefined,
      language: input.language,
      courtSide: input.courtSide,
      rating: input.rating,
      reliability: 0.5,
    },
  });
}

export async function updateUserLanguage(telegramId: string, language: Locale) {
  return prisma.user.update({
    where: { telegramId },
    data: { language },
  });
}

export async function getUserByTelegramId(telegramId: string) {
  return prisma.user.findUnique({
    where: { telegramId },
  });
}

export async function getUserById(id: string) {
  return prisma.user.findUnique({
    where: { id },
  });
}
