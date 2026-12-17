import { describe, expect, it } from "vitest";
import { generateSlots, isBookableSlot, minutesToTime, timeToMinutes } from "./slots";

const weekdays9to5 = [1, 2, 3, 4, 5].map((d) => ({ dayOfWeek: d, startMinute: 540, endMinute: 1020 }));

describe("generateSlots", () => {
  it("creates 30-minute slots inside the host's local hours", () => {
    // Monday 2027-01-04, 06:00 in New York (11:00 UTC)
    const now = new Date("2027-01-04T11:00:00Z");
    const slots = generateSlots({
      timezone: "America/New_York",
      windows: weekdays9to5,
      slotMinutes: 30,
      now,
      days: 1,
    });
    expect(slots).toHaveLength(16); // 9:00 .. 16:30
    expect(slots[0].toISOString()).toBe("2027-01-04T14:00:00.000Z"); // 9:00 EST
    expect(slots.at(-1)!.toISOString()).toBe("2027-01-04T21:30:00.000Z"); // 16:30 EST
  });

  it("uses the host's zone, not the server's, to decide what day it is", () => {
    // 03:00 UTC on Tuesday is still Monday 22:00 in New York
    const now = new Date("2027-01-05T03:00:00Z");
    const slots = generateSlots({
      timezone: "America/New_York",
      windows: [{ dayOfWeek: 1, startMinute: 540, endMinute: 600 }],
      slotMinutes: 30,
      now,
      days: 1,
      minNoticeMinutes: 0,
    });
    // Monday's slots in New York are already in the past, so nothing is left today
    expect(slots).toHaveLength(0);
  });

  it("skips past slots and respects minimum notice", () => {
    // Monday 10:10 New York time
    const now = new Date("2027-01-04T15:10:00Z");
    const slots = generateSlots({
      timezone: "America/New_York",
      windows: weekdays9to5,
      slotMinutes: 30,
      now,
      days: 1,
      minNoticeMinutes: 60,
    });
    // Earliest allowed start is 11:10, so the first slot is 11:30
    expect(slots[0].toISOString()).toBe("2027-01-04T16:30:00.000Z");
  });

  it("removes already-booked slots", () => {
    const now = new Date("2027-01-04T11:00:00Z");
    const booked = [new Date("2027-01-04T14:00:00Z")];
    const slots = generateSlots({
      timezone: "America/New_York",
      windows: weekdays9to5,
      slotMinutes: 30,
      now,
      days: 1,
      booked,
    });
    expect(slots.map((s) => s.toISOString())).not.toContain("2027-01-04T14:00:00.000Z");
    expect(slots).toHaveLength(15);
  });

  it("handles daylight saving time: 9 AM stays 9 AM local after clocks change", () => {
    // Friday 2027-03-12 (EST, UTC-5) and Monday 2027-03-15 (EDT, UTC-4)
    const now = new Date("2027-03-12T05:00:00Z");
    const slots = generateSlots({
      timezone: "America/New_York",
      windows: weekdays9to5,
      slotMinutes: 30,
      now,
      days: 4,
      minNoticeMinutes: 0,
    });
    const iso = slots.map((s) => s.toISOString());
    expect(iso).toContain("2027-03-12T14:00:00.000Z"); // Fri 9:00 EST
    expect(iso).toContain("2027-03-15T13:00:00.000Z"); // Mon 9:00 EDT
  });

  it("works for hosts in other zones (India, UTC+5:30)", () => {
    const now = new Date("2027-01-04T00:00:00Z"); // Mon 05:30 in Kolkata
    const slots = generateSlots({
      timezone: "Asia/Kolkata",
      windows: [{ dayOfWeek: 1, startMinute: 600, endMinute: 660 }], // 10:00-11:00
      slotMinutes: 30,
      now,
      days: 1,
    });
    expect(slots.map((s) => s.toISOString())).toEqual([
      "2027-01-04T04:30:00.000Z",
      "2027-01-04T05:00:00.000Z",
    ]);
  });

  it("ignores invalid windows where end is before start", () => {
    const slots = generateSlots({
      timezone: "UTC",
      windows: [{ dayOfWeek: 1, startMinute: 600, endMinute: 540 }],
      slotMinutes: 30,
      now: new Date("2027-01-04T00:00:00Z"),
      days: 1,
    });
    expect(slots).toEqual([]);
  });
});

describe("isBookableSlot", () => {
  const opts = {
    timezone: "America/New_York",
    windows: weekdays9to5,
    slotMinutes: 30,
    now: new Date("2027-01-04T11:00:00Z"),
  };
  it("accepts a real slot", () => {
    expect(isBookableSlot(new Date("2027-01-04T14:30:00Z"), opts)).toBe(true);
  });
  it("rejects a time outside availability or off the slot grid", () => {
    expect(isBookableSlot(new Date("2027-01-04T03:00:00Z"), opts)).toBe(false);
    expect(isBookableSlot(new Date("2027-01-04T14:10:00Z"), opts)).toBe(false);
  });
});

describe("time helpers", () => {
  it("converts both ways", () => {
    expect(minutesToTime(540)).toBe("09:00");
    expect(timeToMinutes("17:30")).toBe(1050);
  });
});
