-- AlterTable
ALTER TABLE "Game" ADD COLUMN     "lastCloseReminderSentAt" TIMESTAMP(3),
ADD COLUMN     "reminderClose1hSentAt" TIMESTAMP(3),
ADD COLUMN     "reminderUpcoming1hSentAt" TIMESTAMP(3),
ADD COLUMN     "reminderUpcoming24hSentAt" TIMESTAMP(3);
