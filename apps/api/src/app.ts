import cors from "cors";
import express from "express";
import { randomInt } from "node:crypto";
import { z } from "zod";
import { prisma } from "./db.js";

export const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

const userInput = z.object({
  email: z.string().email(),
  displayName: z.string().trim().min(2).max(80),
  faculty: z.string().max(120).optional(),
  programme: z.string().max(120).optional(),
  studyYear: z.string().max(40).optional(),
});
const groupInput = z.object({
  name: z.string().trim().min(3).max(80),
  subject: z.string().trim().min(2).max(80),
  description: z.string().max(500).optional(),
  ownerId: z.string().min(1),
});
const postInput = z.object({
  authorId: z.string().min(1),
  content: z.string().trim().min(1).max(2000),
  type: z.enum(["POST", "QUESTION", "MATERIAL"]).default("POST"),
  resourceUrl: z.string().url().optional().or(z.literal("")),
});
const eventInput = z.object({
  creatorId: z.string().min(1),
  title: z.string().trim().min(3).max(100),
  description: z.string().max(500).optional(),
  startsAt: z.string().datetime(),
  location: z.string().max(160).optional(),
});

app.get("/api/health", async (_req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  res.json({ status: "ok", database: "connected" });
});

app.get("/api/demo", async (_req, res) => {
  const user = await prisma.user.findUnique({ where: { email: "ana.novak@studybuddy.local" } });
  if (!user) return res.status(503).json({ error: "Demo user is missing. Run npm run db:seed." });
  res.json(user);
});

app.post("/api/users", async (req, res) => {
  const input = userInput.safeParse(req.body);
  if (!input.success) return res.status(400).json({ error: "Invalid user data", details: input.error.flatten() });
  try {
    const user = await prisma.user.create({ data: input.data });
    return res.status(201).json(user);
  } catch (error) {
    if (isUniqueError(error)) return res.status(409).json({ error: "An account with this email already exists." });
    throw error;
  }
});

app.patch("/api/users/:id", async (req, res) => {
  const input = userInput.partial().omit({ email: true }).safeParse(req.body);
  if (!input.success) return res.status(400).json({ error: "Invalid profile data", details: input.error.flatten() });
  const user = await prisma.user.update({ where: { id: req.params.id }, data: input.data });
  res.json(user);
});

app.get("/api/groups", async (req, res) => {
  const query = typeof req.query.q === "string" ? req.query.q : "";
  const groups = await prisma.studyGroup.findMany({
    where: query ? { OR: [{ name: { contains: query, mode: "insensitive" } }, { subject: { contains: query, mode: "insensitive" } }] } : {},
    include: { owner: { select: { id: true, displayName: true } }, _count: { select: { memberships: true } } },
    orderBy: { createdAt: "desc" },
  });
  res.json(groups);
});

app.post("/api/groups", async (req, res) => {
  const input = groupInput.safeParse(req.body);
  if (!input.success) return res.status(400).json({ error: "Invalid group data", details: input.error.flatten() });
  const { ownerId, ...group } = input.data;
  const created = await prisma.studyGroup.create({
    data: {
      ...group,
      joinCode: createJoinCode(),
      owner: { connect: { id: ownerId } },
      memberships: { create: { userId: ownerId } },
    },
    include: { _count: { select: { memberships: true } } },
  });
  res.status(201).json(created);
});

app.get("/api/groups/:id", async (req, res) => {
  const group = await prisma.studyGroup.findUnique({
    where: { id: req.params.id },
    include: {
      owner: { select: { id: true, displayName: true } },
      memberships: { include: { user: { select: { id: true, displayName: true } } } },
      posts: { include: { author: { select: { id: true, displayName: true } } }, orderBy: { createdAt: "desc" } },
      events: { orderBy: { startsAt: "asc" } },
    },
  });
  if (!group) return res.status(404).json({ error: "Group not found" });
  res.json(group);
});

app.post("/api/groups/:id/join", async (req, res) => {
  const input = z.object({ userId: z.string().min(1), joinCode: z.string().optional() }).safeParse(req.body);
  if (!input.success) return res.status(400).json({ error: "Invalid join data" });
  const group = await prisma.studyGroup.findUnique({ where: { id: req.params.id } });
  if (!group) return res.status(404).json({ error: "Group not found" });
  if (!group.isOpen && input.data.joinCode !== group.joinCode) return res.status(403).json({ error: "A valid invite code is required." });
  await prisma.membership.upsert({
    where: { userId_groupId: { userId: input.data.userId, groupId: group.id } },
    create: { userId: input.data.userId, groupId: group.id }, update: {},
  });
  res.json({ joined: true, groupId: group.id });
});

app.post("/api/groups/:id/posts", async (req, res) => {
  const input = postInput.safeParse(req.body);
  if (!input.success) return res.status(400).json({ error: "Invalid post data", details: input.error.flatten() });
  const membership = await prisma.membership.findUnique({ where: { userId_groupId: { userId: input.data.authorId, groupId: req.params.id } } });
  if (!membership) return res.status(403).json({ error: "Join the group before posting." });
  const post = await prisma.groupPost.create({ data: { groupId: req.params.id, ...input.data, resourceUrl: input.data.resourceUrl || null }, include: { author: { select: { displayName: true } } } });
  res.status(201).json(post);
});

app.get("/api/events", async (req, res) => {
  const userId = typeof req.query.userId === "string" ? req.query.userId : "";
  const events = await prisma.studyEvent.findMany({
    where: { group: { memberships: { some: { userId } } } },
    include: { group: { select: { id: true, name: true, subject: true } } },
    orderBy: { startsAt: "asc" },
  });
  res.json(events);
});

app.post("/api/groups/:id/events", async (req, res) => {
  const input = eventInput.safeParse(req.body);
  if (!input.success) return res.status(400).json({ error: "Invalid event data", details: input.error.flatten() });
  const membership = await prisma.membership.findUnique({ where: { userId_groupId: { userId: input.data.creatorId, groupId: req.params.id } } });
  if (!membership) return res.status(403).json({ error: "Join the group before adding an event." });
  const { startsAt, ...fields } = input.data;
  const event = await prisma.studyEvent.create({ data: { ...fields, startsAt: new Date(startsAt), groupId: req.params.id } });
  res.status(201).json(event);
});

app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(error);
  res.status(500).json({ error: "Unexpected server error" });
});

function createJoinCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join("");
}

function isUniqueError(error: unknown): error is { code: string } {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}
