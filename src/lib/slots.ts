import { TZDate } from "@date-fns/tz";

export type WeeklyWindow = {
  dayOfWeek: number; // 0 = Sunday ... 6 = Saturday, in the host's time zone
  startMinute: number; // minutes after local midnight
  endMinute: number;
};

export type SlotOptions = {
  /** Host's IANA time zone. Availability windows are interpreted in this zone. */
  timezone: string;
  windows: WeeklyWindow[];
  slotMinutes: number;
  /** Current time. Passed in so the function stays pure and testable. */
  now: Date;
  /** How many days ahead guests can book, starting today in the host's zone. */
  days?: number;
  /** Guests can't book slots starting sooner than this. */
  minNoticeMinutes?: number;
  /** Start times of confirmed bookings, which are removed from the result. */
  booked?: Date[];
};

/**
 * Builds the list of bookable slot start times as UTC instants.
 *
 * The key idea: availability is defined in the HOST's local time
 * ("Mon 9:00–17:00 in New York"), so each window is converted to a real
 * instant using the host's zone. That conversion handles daylight saving
 * time correctly. The browser later displays each instant in the GUEST's zone.
 */
export function generateSlots({
  timezone,
  windows,
  slotMinutes,
  now,
  days = 14,
  minNoticeMinutes = 60,
  booked = [],
}: SlotOptions): Date[] {
  if (slotMinutes <= 0) throw new Error("slotMinutes must be positive");

  const earliest = now.getTime() + minNoticeMinutes * 60_000;
  const bookedTimes = new Set(booked.map((d) => d.getTime()));
  const byDay = new Map<number, WeeklyWindow[]>();
  for (const w of windows) {
    if (w.endMinute <= w.startMinute) continue;
    byDay.set(w.dayOfWeek, [...(byDay.get(w.dayOfWeek) ?? []), w]);
  }

  // "Today" as seen in the host's time zone
  const today = new TZDate(now.getTime(), timezone);
  const seen = new Set<number>();
  const slots: Date[] = [];

  for (let i = 0; i < days; i++) {
    // Local midnight of day i in the host's zone (month/day overflow is handled)
    const day = new TZDate(today.getFullYear(), today.getMonth(), today.getDate() + i, timezone);
    for (const w of byDay.get(day.getDay()) ?? []) {
      for (let m = w.startMinute; m + slotMinutes <= w.endMinute; m += slotMinutes) {
        const start = new TZDate(
          day.getFullYear(),
          day.getMonth(),
          day.getDate(),
          Math.floor(m / 60),
          m % 60,
          timezone,
        );
        const t = start.getTime();
        // `seen` guards against duplicates around daylight saving changes
        if (t < earliest || bookedTimes.has(t) || seen.has(t)) continue;
        seen.add(t);
        slots.push(new Date(t));
      }
    }
  }

  return slots.sort((a, b) => a.getTime() - b.getTime());
}

/** Server-side check that a requested start time is a real, open slot. */
export function isBookableSlot(start: Date, options: SlotOptions): boolean {
  return generateSlots(options).some((s) => s.getTime() === start.getTime());
}

/** 540 -> "09:00" */
export function minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** "09:00" -> 540 */
export function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}
