"use client";

import { useActionState, useState } from "react";
import type { WeeklyWindow } from "@/lib/slots";
import { minutesToTime } from "@/lib/slots";
import { saveAvailability } from "../actions";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// 00:00, 00:30, ... 24:00 as options
const TIMES = Array.from({ length: 49 }, (_, i) => minutesToTime(i * 30));

function label(time: string) {
  const [h, m] = time.split(":").map(Number);
  if (h === 24) return "12:00 AM (midnight)";
  const suffix = h < 12 ? "AM" : "PM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function AvailabilityForm({ initial }: { initial: WeeklyWindow[] }) {
  const [state, formAction, pending] = useActionState(saveAvailability, undefined);
  const [enabled, setEnabled] = useState(() => DAYS.map((_, d) => initial.some((w) => w.dayOfWeek === d)));

  return (
    <form action={formAction} className="mt-6">
      <ul className="divide-y divide-slate-100">
        {DAYS.map((day, d) => {
          const w = initial.find((x) => x.dayOfWeek === d);
          return (
            <li key={day} className="flex flex-wrap items-center gap-4 py-3">
              <label className="flex w-36 items-center gap-3 font-medium">
                <input
                  type="checkbox"
                  name={`enabled-${d}`}
                  checked={enabled[d]}
                  onChange={(e) => setEnabled((prev) => prev.map((v, i) => (i === d ? e.target.checked : v)))}
                  className="size-4 accent-indigo-600"
                />
                {day}
              </label>
              {enabled[d] ? (
                <div className="flex items-center gap-2">
                  <select
                    name={`start-${d}`}
                    defaultValue={minutesToTime(w?.startMinute ?? 540)}
                    className="input w-36"
                    aria-label={`${day} start time`}
                  >
                    {TIMES.slice(0, -1).map((t) => (
                      <option key={t} value={t}>
                        {label(t)}
                      </option>
                    ))}
                  </select>
                  <span className="text-slate-400">to</span>
                  <select
                    name={`end-${d}`}
                    defaultValue={minutesToTime(w?.endMinute ?? 1020)}
                    className="input w-44"
                    aria-label={`${day} end time`}
                  >
                    {TIMES.slice(1).map((t) => (
                      <option key={t} value={t}>
                        {label(t)}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <span className="text-sm text-slate-400">Unavailable</span>
              )}
            </li>
          );
        })}
      </ul>

      <div className="mt-6 flex items-center gap-4">
        <button className="btn-primary" disabled={pending}>
          {pending ? "Saving..." : "Save availability"}
        </button>
        {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
        {state?.success && <p className="text-sm text-green-700">{state.success}</p>}
      </div>
    </form>
  );
}
