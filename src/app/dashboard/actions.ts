"use server";

import { and, eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { availability, bookings, users } from "@/db/schema";
import { getUserId } from "@/lib/data";
import { timeToMinutes } from "@/lib/slots";

export type FormState = { error?: string; success?: string } | undefined;

const RESERVED = new Set(["dashboard", "sign-in", "sign-up", "api", "admin", "settings"]);

const profileSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Username must be at least 3 characters")
    .max(30, "Username must be 30 characters or fewer")
    .regex(/^[a-z0-9-]+$/, "Use only lowercase letters, numbers, and dashes")
    .refine((u) => !RESERVED.has(u), "That username is reserved"),
  displayName: z.string().trim().min(1, "Enter your name").max(60),
  timezone: z.string().refine(isValidTimeZone, "Pick a valid time zone"),
});

function isValidTimeZone(tz: string) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export async function createProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await getUserId();
  if (!userId) return { error: "Please sign in again." };

  const parsed = profileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const taken = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.username, parsed.data.username))
    .limit(1);
  if (taken.length > 0 && taken[0].id !== userId) return { error: "That username is taken" };

  await db.transaction(async (tx) => {
    await tx
      .insert(users)
      .values({ id: userId, ...parsed.data })
      .onConflictDoUpdate({ target: users.id, set: parsed.data });

    // Sensible default so the booking page works right away: Mon–Fri, 9 AM–5 PM
    const existing = await tx.select().from(availability).where(eq(availability.userId, userId));
    if (existing.length === 0) {
      await tx.insert(availability).values(
        [1, 2, 3, 4, 5].map((dayOfWeek) => ({ userId, dayOfWeek, startMinute: 540, endMinute: 1020 })),
      );
    }
  });

  redirect("/dashboard");
}

export async function saveAvailability(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await getUserId();
  if (!userId) return { error: "Please sign in again." };

  const rows: { userId: string; dayOfWeek: number; startMinute: number; endMinute: number }[] = [];
  for (let day = 0; day < 7; day++) {
    if (formData.get(`enabled-${day}`) !== "on") continue;
    const start = String(formData.get(`start-${day}`) ?? "");
    const end = String(formData.get(`end-${day}`) ?? "");
    if (!/^\d{2}:\d{2}$/.test(start) || !/^\d{2}:\d{2}$/.test(end)) {
      return { error: "Pick a start and end time for every day you turn on." };
    }
    const startMinute = timeToMinutes(start);
    const endMinute = timeToMinutes(end);
    if (endMinute <= startMinute) return { error: "End time must be after start time." };
    rows.push({ userId, dayOfWeek: day, startMinute, endMinute });
  }

  // Replace the whole week atomically
  await db.transaction(async (tx) => {
    await tx.delete(availability).where(eq(availability.userId, userId));
    if (rows.length > 0) await tx.insert(availability).values(rows);
  });

  refresh();
  return { success: "Availability saved." };
}

export async function cancelBooking(formData: FormData) {
  const userId = await getUserId();
  if (!userId) return;
  const id = z.uuid().safeParse(formData.get("bookingId"));
  if (!id.success) return;

  // The hostId check makes sure hosts can only cancel their own bookings
  await db
    .update(bookings)
    .set({ status: "cancelled" })
    .where(and(eq(bookings.id, id.data), eq(bookings.hostId, userId)));

  refresh();
}
