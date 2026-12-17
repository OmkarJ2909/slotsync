import { sql } from "drizzle-orm";
import {
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * A host is a signed-in user who shares a booking link.
 * `id` is the Clerk user id, so we never store passwords ourselves.
 */
export const users = pgTable("users", {
  id: text("id").primaryKey(),
  username: text("username").notNull().unique(),
  displayName: text("display_name").notNull(),
  // IANA time zone, e.g. "America/New_York". Availability is stored in this zone.
  timezone: text("timezone").notNull(),
  slotMinutes: integer("slot_minutes").notNull().default(30),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Weekly availability: one time window per weekday, in the host's local time.
 * Minutes are counted from local midnight (9:00 AM = 540).
 */
export const availability = pgTable(
  "availability",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    dayOfWeek: integer("day_of_week").notNull(), // 0 = Sunday ... 6 = Saturday
    startMinute: integer("start_minute").notNull(),
    endMinute: integer("end_minute").notNull(),
  },
  (t) => [uniqueIndex("availability_user_day_idx").on(t.userId, t.dayOfWeek)],
);

export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    hostId: text("host_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    guestName: text("guest_name").notNull(),
    guestEmail: text("guest_email").notNull(),
    // Always stored in UTC; converted to each viewer's time zone for display.
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    status: text("status", { enum: ["confirmed", "cancelled"] })
      .notNull()
      .default("confirmed"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // Double-booking protection lives in the database, not just in app code:
    // two guests racing for the same slot can't both succeed.
    uniqueIndex("bookings_no_double_booking_idx")
      .on(t.hostId, t.startsAt)
      .where(sql`${t.status} = 'confirmed'`),
    index("bookings_host_starts_idx").on(t.hostId, t.startsAt),
  ],
);

export type User = typeof users.$inferSelect;
export type AvailabilityRow = typeof availability.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
