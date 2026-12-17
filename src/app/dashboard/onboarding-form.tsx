"use client";

import { useActionState, useState } from "react";
import { useBrowserTimeZone, useTimeZoneList } from "@/lib/use-browser-timezone";
import { createProfile } from "./actions";

export function OnboardingForm() {
  const [state, formAction, pending] = useActionState(createProfile, undefined);
  // Default to the browser's zone until the user picks another one
  const browserZone = useBrowserTimeZone("UTC");
  const [picked, setPicked] = useState<string | null>(null);
  const timezone = picked ?? browserZone;
  const zones = useTimeZoneList(timezone);

  return (
    <div className="card mx-auto max-w-lg p-8">
      <h2 className="text-xl font-semibold">Set up your booking page</h2>
      <p className="mt-1 text-sm text-slate-600">
        This takes 30 seconds. We&apos;ll start you with Mon–Fri, 9 AM–5 PM, which you can change anytime.
      </p>

      <form action={formAction} className="mt-6 space-y-4">
        <div>
          <label htmlFor="displayName" className="label">
            Your name
          </label>
          <input id="displayName" name="displayName" className="input" placeholder="Alex Kim" required />
        </div>
        <div>
          <label htmlFor="username" className="label">
            Booking link
          </label>
          <div className="flex items-center rounded-lg border border-slate-300 bg-white shadow-sm focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20">
            <span className="pl-3 text-sm text-slate-500">slotsync/</span>
            <input
              id="username"
              name="username"
              className="w-full rounded-r-lg bg-transparent px-1 py-2 text-sm outline-none"
              placeholder="alex"
              pattern="[a-z0-9\-]{3,30}"
              title="3–30 lowercase letters, numbers, or dashes"
              required
            />
          </div>
        </div>
        <div>
          <label htmlFor="timezone" className="label">
            Your time zone
          </label>
          <select
            id="timezone"
            name="timezone"
            className="input"
            value={timezone}
            onChange={(e) => setPicked(e.target.value)}
          >
            {zones.map((z) => (
              <option key={z} value={z}>
                {z.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </div>

        {state?.error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}

        <button className="btn-primary w-full" disabled={pending}>
          {pending ? "Creating..." : "Create booking page"}
        </button>
      </form>
    </div>
  );
}
