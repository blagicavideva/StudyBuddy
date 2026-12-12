import { prisma } from "./db.js";

const demo = await prisma.user.upsert({
  where: { email: "ana.novak@studybuddy.local" },
  update: {},
  create: {
    email: "ana.novak@studybuddy.local",
    displayName: "Ana Novak",
    faculty: "FERI, Univerza v Mariboru",
    programme: "Računalništvo in informatika",
    studyYear: "2. letnik",
  },
});

const groups = [
  { name: "Programiranje 1 — priprava na kolokvij", subject: "Programiranje 1", description: "Naloge, primeri in skupno reševanje." },
  { name: "Podatkovne baze", subject: "Podatkovne baze", description: "SQL, normalizacija in priprava na izpit." },
  { name: "Matematika za računalničarje", subject: "Matematika", description: "Skupno reševanje vaj in razlaga snovi." },
];

for (const item of groups) {
  const group = await prisma.studyGroup.upsert({
    where: { joinCode: `DEMO${item.subject.replaceAll(" ", "").toUpperCase()}` },
    update: {},
    create: { ...item, joinCode: `DEMO${item.subject.replaceAll(" ", "").toUpperCase()}`, ownerId: demo.id },
  });
  await prisma.membership.upsert({
    where: { userId_groupId: { userId: demo.id, groupId: group.id } },
    update: {}, create: { userId: demo.id, groupId: group.id },
  });
}

console.log(`Seeded demo profile ${demo.email} and ${groups.length} groups.`);
await prisma.$disconnect();
