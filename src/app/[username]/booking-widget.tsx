"use client";

import { useActionState, useMemo, useState } from "react";
import { dateKey, formatDateTime, formatTime, zoneName } from "@/lib/format";
import { useBrowserTimeZone, useTimeZoneList } from "@/lib/use-browser-timezone";
import { bookSlot, type BookingState } from "./actions";

type Props = {
  username: string;
  hostName: string;
  hostTimezone: string;
  slotMinutes: number;
  slots: string[]; // ISO strings (UTC)
};

export function BookingWidget({ username, hostName, hostTimezone, slotMinutes, slots }: Props) {
  // Show times in the guest's own zone (the server renders the host's zone,
  // then the browser's zone takes over on hydration). The guest can override it.
  const browserZone = useBrowserTimeZone(hostTimezone);
  const [pickedZone, setPickedZone] = useState<string | null>(null);
  const timeZone = pickedZone ?? browserZone;
  const zones = useTimeZoneList(timeZone);

  // Slots that failed because someone else took them are hidden locally
  const [taken, setTaken] = useState<string[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const available = useMemo(() => slots.filter((s) => !taken.includes(s)), [slots, taken]);

  const [state, formAction, pending] = useActionState<BookingState, FormData>(
    async (prev, formData) => {
      const result = await bookSlot(prev, formData);
      if (result.status === "error" && result.slotTaken) {
        const slot = String(formData.get("startsAt"));
        setTaken((t) => [...t, slot]);
        setSelectedSlot(null);
      }
      return result;
    },
    { status: "idle" },
  );

  // Group slots by calendar day *in the guest's time zone*
  const days = useMemo(() => {
    const map = new Map<string, Date[]>();
    for (const iso of available) {
      const d = new Date(iso);
      const key = dateKey(d, timeZone);
      map.set(key, [...(map.get(key) ?? []), d]);
    }
    return [...map.entries()];
  }, [available, timeZone]);

  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const activeDay = days.find(([k]) => k === selectedDay) ?? days[0];

  if (state.status === "booked") {
    return (
      <div className="card mx-auto max-w-md p-8 text-center">
        <div className="mx-auto grid size-12 place-items-center rounded-full bg-green-100 text-2xl text-green-700">
          ✓
        </div>
        <h1 className="mt-4 text-xl font-semibold">You&apos;re booked!</h1>
        <p className="mt-2 text-slate-600">
          {slotMinutes}-minute meeting with {state.hostName}
        </p>
        <p className="mt-4 rounded-lg bg-slate-50 p-3 font-medium">
          {formatDateTime(new Date(state.startsAt), timeZone)}
          <span className="block text-xs font-normal text-slate-500">{zoneName(timeZone)}</span>
        </p>
      </div>
    );
  }

  return (
    <div className="card grid overflow-hidden md:grid-cols-[18rem_1fr]">
      <aside className="border-b border-slate-200 bg-slate-50 p-6 md:border-r md:border-b-0">
        <p className="text-sm text-slate-500">Book a meeting with</p>
        <h1 className="text-xl font-semibold">{hostName}</h1>
        <p className="mt-3 text-sm text-slate-600">⏱ {slotMinutes} minutes</p>

        <label htmlFor="tz" className="label mt-6">
          Showing times in
        </label>
        <select id="tz" className="input" value={timeZone} onChange={(e) => setPickedZone(e.target.value)}>
          {zones.map((z) => (
            <option key={z} value={z}>
              {z.replaceAll("_", " ")}
            </option>
          ))}
        </select>
        <p className="mt-1 text-xs text-slate-500">{zoneName(timeZone)}</p>
      </aside>

      <section className="p-6">
        {days.length === 0 ? (
          <p className="py-16 text-center text-slate-600">
            No open times in the next two weeks. Please check back later.
          </p>
        ) : (
          <>
            <h2 className="mb-3 font-medium">Pick a day</h2>
            <div className="flex gap-2 overflow-x-auto pb-2">
              {days.map(([key, list]) => {
                const d = list[0];
                const active = activeDay?.[0] === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setSelectedDay(key);
                      setSelectedSlot(null);
                    }}
                    className={`min-w-16 shrink-0 rounded-xl border px-3 py-2 text-center transition ${
                      active
                        ? "border-indigo-600 bg-indigo-600 text-white"
                        : "border-slate-200 bg-white hover:border-indigo-300"
                    }`}
                  >
                    <span className="block text-xs uppercase opacity-80">
                      {new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone }).format(d)}
                    </span>
                    <span className="block text-lg font-semibold">
                      {new Intl.DateTimeFormat("en-US", { day: "numeric", timeZone }).format(d)}
                    </span>
                    <span className="block text-xs opacity-80">
                      {new Intl.DateTimeFormat("en-US", { month: "short", timeZone }).format(d)}
                    </span>
                  </button>
                );
              })}
            </div>

            <h2 className="mt-6 mb-3 font-medium">Pick a time</h2>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {activeDay?.[1].map((d) => {
                const iso = d.toISOString();
                const active = selectedSlot === iso;
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => setSelectedSlot(iso)}
                    className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                      active
                        ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                        : "border-slate-200 hover:border-indigo-300"
                    }`}
                  >
                    {formatTime(d, timeZone)}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {state.status === "error" && (
          <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.message}</p>
        )}

        {selectedSlot && (
          <form action={formAction} className="mt-6 space-y-3 border-t border-slate-200 pt-6">
            <p className="text-sm">
              Booking <strong>{formatDateTime(new Date(selectedSlot), timeZone)}</strong>
            </p>
            <input type="hidden" name="username" value={username} />
            <input type="hidden" name="startsAt" value={selectedSlot} />
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="guestName" className="label">
                  Your name
                </label>
                <input id="guestName" name="guestName" className="input" required />
              </div>
              <div>
                <label htmlFor="guestEmail" className="label">
                  Email
                </label>
                <input id="guestEmail" name="guestEmail" type="email" className="input" required />
              </div>
            </div>
            <button className="btn-primary" disabled={pending}>
              {pending ? "Booking..." : "Confirm booking"}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
