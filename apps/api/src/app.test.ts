import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import request from "supertest";
import { app } from "./app.js";
import { prisma } from "./db.js";

describe("StudyBuddy group API", () => {
  const suffix = randomUUID();
  let ownerId = "";
  let memberId = "";
  let groupId = "";

  beforeAll(async () => {
    const [owner, member] = await Promise.all([
      prisma.user.create({ data: { email: `owner-${suffix}@test.local`, displayName: "Test Owner" } }),
      prisma.user.create({ data: { email: `member-${suffix}@test.local`, displayName: "Test Member" } }),
    ]);
    ownerId = owner.id;
    memberId = member.id;
  });

  afterAll(async () => {
    if (ownerId) await prisma.user.delete({ where: { id: ownerId } });
    if (memberId) await prisma.user.delete({ where: { id: memberId } });
    await prisma.$disconnect();
  });

  it("creates a group and automatically makes its owner a member", async () => {
    const response = await request(app).post("/api/groups").send({
      name: "Testna skupina",
      subject: "Programiranje 1",
      description: "Integracijski preizkus",
      ownerId,
    });
    expect(response.status).toBe(201);
    expect(response.body.joinCode).toHaveLength(6);
    expect(response.body._count.memberships).toBe(1);
    groupId = response.body.id;
  });

  it("requires membership before posting, then returns group content", async () => {
    const denied = await request(app).post(`/api/groups/${groupId}/posts`).send({ authorId: memberId, content: "Živjo" });
    expect(denied.status).toBe(403);

    const joined = await request(app).post(`/api/groups/${groupId}/join`).send({ userId: memberId });
    expect(joined.status).toBe(200);

    const posted = await request(app).post(`/api/groups/${groupId}/posts`).send({ authorId: memberId, content: "Kdaj se dobimo?", type: "QUESTION" });
    expect(posted.status).toBe(201);
    expect(posted.body.type).toBe("QUESTION");

    const details = await request(app).get(`/api/groups/${groupId}`);
    expect(details.status).toBe(200);
    expect(details.body.memberships).toHaveLength(2);
    expect(details.body.posts[0].content).toBe("Kdaj se dobimo?");

    const event = await request(app).post(`/api/groups/${groupId}/events`).send({
      creatorId: memberId,
      title: "Skupno učenje",
      startsAt: new Date(Date.now() + 60_000).toISOString(),
      location: "Knjižnica",
    });
    expect(event.status).toBe(201);
    const calendar = await request(app).get(`/api/events?userId=${memberId}`);
    expect(calendar.body.some((item: { title: string }) => item.title === "Skupno učenje")).toBe(true);
  });

  it("validates malformed group input", async () => {
    const response = await request(app).post("/api/groups").send({ name: "x", subject: "", ownerId });
    expect(response.status).toBe(400);
  });
});
