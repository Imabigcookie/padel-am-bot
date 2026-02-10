import { prisma } from "../src/db/prisma.js";

/** No-op seed (courts are now an enum). Run migrations only. */
async function main() {
  await prisma.$connect();
  console.log("Seed complete (no data to seed).");
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
