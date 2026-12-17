/**
 * Integration tests for booking against a real Postgres database.
 * Skipped unless TEST_DATABASE_URL points at a database with the migrations applied.
 * Never point this at your production database: it creates and deletes rows.
 *
 *   TEST_DATABASE_URL=postgres://... npm test
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@clerk/nextjs/server", () => ({ auth: async () => ({ userId: null }) }));

const url = process.env.TEST_DATABASE_URL;
const HOST_ID = "user_integration_test";
const USERNAME = "integration-test-host";

describe.skipIf(!url)("bookSlot (integration)", () => {
  // Loaded lazily so DATABASE_URL is set before the db module reads it
  let mod: typeof import("./actions");
  let dbMod: typeof import("@/db");
  let schema: typeof import("@/db/schema");
  let slots: Date[];

  function form(startsAt: Date, name = "Guest", email = "guest@example.com") {
    const fd = new FormData();
    fd.set("username", USERNAME);
    fd.set("startsAt", startsAt.toISOString());
    fd.set("guestName", name);
    fd.set("guestEmail", email);
    return fd;
  }

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    mod = await import("./actions");
    dbMod = await import("@/db");
    schema = await import("@/db/schema");
    const { eq } = await import("drizzle-orm");
    const { generateSlots } = await import("@/lib/slots");

    await dbMod.db.delete(schema.users).where(eq(schema.users.id, HOST_ID));
    await dbMod.db.insert(schema.users).values({
      id: HOST_ID,
      username: USERNAME,
      displayName: "Test Host",
      timezone: "America/New_York",
    });
    const windows = [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
      userId: HOST_ID,
      dayOfWeek,
      startMinute: 540,
      endMinute: 1020,
    }));
    await dbMod.db.insert(schema.availability).values(windows);
    slots = generateSlots({ timezone: "America/New_York", windows, slotMinutes: 30, now: new Date() });
  });

  afterAll(async () => {
    if (!dbMod) return;
    const { eq } = await import("drizzle-orm");
    await dbMod.db.delete(schema.users).where(eq(schema.users.id, HOST_ID)); // cascades
  });

  it("books an open slot", async () => {
    const result = await mod.bookSlot({ status: "idle" }, form(slots[0]));
    expect(result).toMatchObject({ status: "booked", hostName: "Test Host" });
  });

  it("rejects the same slot a second time", async () => {
    const result = await mod.bookSlot({ status: "idle" }, form(slots[0], "Second"));
    expect(result).toMatchObject({ status: "error", slotTaken: true });
  });

  it("rejects a time outside the host's availability", async () => {
    const bad = new Date(slots[1].getTime() + 10 * 60_000); // off the 30-minute grid
    const result = await mod.bookSlot({ status: "idle" }, form(bad));
    expect(result).toMatchObject({ status: "error", slotTaken: true });
  });

  it("lets only one of two simultaneous requests win", async () => {
    const target = slots[2];
    const results = await Promise.all([
      mod.bookSlot({ status: "idle" }, form(target, "A", "a@example.com")),
      mod.bookSlot({ status: "idle" }, form(target, "B", "b@example.com")),
    ]);
    expect(results.filter((r) => r.status === "booked")).toHaveLength(1);
    expect(results.filter((r) => r.status === "error")).toHaveLength(1);
  });

  it("allows rebooking a slot after the booking is cancelled", async () => {
    const { and, eq } = await import("drizzle-orm");
    const target = slots[3];
    expect((await mod.bookSlot({ status: "idle" }, form(target))).status).toBe("booked");
    await dbMod.db
      .update(schema.bookings)
      .set({ status: "cancelled" })
      .where(and(eq(schema.bookings.hostId, HOST_ID), eq(schema.bookings.startsAt, target)));
    expect((await mod.bookSlot({ status: "idle" }, form(target, "Rebook"))).status).toBe("booked");
  });

  it("validates guest input", async () => {
    const result = await mod.bookSlot({ status: "idle" }, form(slots[4], "Guest", "not-an-email"));
    expect(result).toMatchObject({ status: "error", message: "Enter a valid email address" });
  });
});
