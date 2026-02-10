import { prisma } from "../src/db/prisma.js";

async function main() {
  const courts = [
    { name: "Multi", slug: "multi", order: 1 },
    { name: "Orange", slug: "orange", order: 2 },
    { name: "Vardanyants", slug: "vardanyants", order: 3 },
  ];
  for (const c of courts) {
    await prisma.court.upsert({
      where: { slug: c.slug },
      create: c,
      update: { name: c.name, order: c.order },
    });
  }
  console.log("Seeded 3 courts.");
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
