import "server-only";
import { auth } from "@clerk/nextjs/server";
import { and, asc, eq, gte } from "drizzle-orm";
import { db } from "@/db";
import { availability, bookings, users } from "@/db/schema";

/** Clerk user id of the signed-in host, or null. */
export async function getUserId() {
  const { userId } = await auth();
  return userId;
}

/** The signed-in host's profile, or null if they haven't finished onboarding. */
export async function getCurrentHost() {
  const userId = await getUserId();
  if (!userId) return null;
  const [host] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return host ?? null;
}

export async function getHostByUsername(username: string) {
  const [host] = await db
    .select()
    .from(users)
    .where(eq(users.username, username.toLowerCase()))
    .limit(1);
  return host ?? null;
}

export async function getWindows(userId: string) {
  return db
    .select()
    .from(availability)
    .where(eq(availability.userId, userId))
    .orderBy(asc(availability.dayOfWeek));
}

export async function getConfirmedBookingsFrom(hostId: string, from: Date) {
  return db
    .select()
    .from(bookings)
    .where(
      and(eq(bookings.hostId, hostId), eq(bookings.status, "confirmed"), gte(bookings.startsAt, from)),
    )
    .orderBy(asc(bookings.startsAt));
}

/** Bookings for the host dashboard, split into upcoming and past/cancelled. */
export async function getDashboardBookings(hostId: string) {
  const all = await db
    .select()
    .from(bookings)
    .where(eq(bookings.hostId, hostId))
    .orderBy(asc(bookings.startsAt));
  const now = Date.now();
  return {
    upcoming: all.filter((b) => b.status === "confirmed" && b.startsAt.getTime() >= now),
    past: all.filter((b) => b.status === "cancelled" || b.startsAt.getTime() < now).reverse(),
  };
}
