"use server";

import { z } from "zod";
import { db } from "@/db";
import { bookings } from "@/db/schema";
import { getConfirmedBookingsFrom, getHostByUsername, getWindows } from "@/lib/data";
import { isBookableSlot } from "@/lib/slots";

export type BookingState =
  | { status: "idle" }
  | { status: "error"; message: string; slotTaken?: boolean }
  | { status: "booked"; startsAt: string; hostName: string };

const bookingSchema = z.object({
  username: z.string().min(1),
  startsAt: z.iso.datetime(),
  guestName: z.string().trim().min(1, "Enter your name").max(80),
  guestEmail: z.email("Enter a valid email address").max(200),
});

export async function bookSlot(_prev: BookingState, formData: FormData): Promise<BookingState> {
  const parsed = bookingSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };
  const { username, guestName, guestEmail } = parsed.data;
  const startsAt = new Date(parsed.data.startsAt);

  const host = await getHostByUsername(username);
  if (!host) return { status: "error", message: "This booking page no longer exists." };

  // Never trust the time sent by the browser: re-check it against real availability.
  const now = new Date();
  const [windows, booked] = await Promise.all([
    getWindows(host.id),
    getConfirmedBookingsFrom(host.id, now),
  ]);
  const ok = isBookableSlot(startsAt, {
    timezone: host.timezone,
    windows,
    slotMinutes: host.slotMinutes,
    now,
    booked: booked.map((b) => b.startsAt),
  });
  if (!ok) {
    return {
      status: "error",
      message: "That time is no longer available. Please pick another slot.",
      slotTaken: true,
    };
  }

  try {
    await db.insert(bookings).values({
      hostId: host.id,
      guestName,
      guestEmail: guestEmail.toLowerCase(),
      startsAt,
      endsAt: new Date(startsAt.getTime() + host.slotMinutes * 60_000),
    });
  } catch (err) {
    // 23505 = unique violation: someone else booked this exact slot a moment ago
    if (isUniqueViolation(err)) {
      return {
        status: "error",
        message: "Someone just booked that slot. Please pick another time.",
        slotTaken: true,
      };
    }
    throw err;
  }

  return { status: "booked", startsAt: startsAt.toISOString(), hostName: host.displayName };
}

function isUniqueViolation(err: unknown): boolean {
  let e: unknown = err;
  // Drizzle wraps driver errors; the Postgres error is on `cause`
  for (let i = 0; i < 3 && e; i++) {
    if (typeof e === "object" && e !== null && "code" in e && (e as { code: unknown }).code === "23505") {
      return true;
    }
    e = (e as { cause?: unknown }).cause;
  }
  return false;
}
