import { connection } from "next/server";
import { Suspense } from "react";
import { getCurrentHost, getDashboardBookings } from "@/lib/data";
import { formatDateTime, zoneName } from "@/lib/format";
import { cancelBooking } from "./actions";
import { CopyLink } from "./copy-link";
import { OnboardingForm } from "./onboarding-form";

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}

async function DashboardContent() {
  await connection();
  const host = await getCurrentHost();
  if (!host) return <OnboardingForm />;

  const { upcoming, past } = await getDashboardBookings(host.id);

  return (
    <div className="space-y-8">
      <section className="card flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <p className="text-sm text-slate-600">Your booking link</p>
          <p className="font-mono text-lg font-medium">/{host.username}</p>
          <p className="mt-1 text-xs text-slate-500">
            Times below are shown in {zoneName(host.timezone)} ({host.timezone})
          </p>
        </div>
        <CopyLink path={`/${host.username}`} />
      </section>

      <section>
        <h2 className="mb-3 font-semibold">Upcoming ({upcoming.length})</h2>
        {upcoming.length === 0 ? (
          <div className="card p-8 text-center text-sm text-slate-600">
            No upcoming bookings yet. Share your link to get your first one.
          </div>
        ) : (
          <ul className="card divide-y divide-slate-100">
            {upcoming.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-medium">{formatDateTime(b.startsAt, host.timezone)}</p>
                  <p className="text-sm text-slate-600">
                    {b.guestName} · {b.guestEmail}
                  </p>
                </div>
                <form action={cancelBooking}>
                  <input type="hidden" name="bookingId" value={b.id} />
                  <button className="btn-outline hover:border-red-300 hover:text-red-600">Cancel</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      {past.length > 0 && (
        <section>
          <h2 className="mb-3 font-semibold text-slate-600">Past and cancelled</h2>
          <ul className="card divide-y divide-slate-100 opacity-80">
            {past.slice(0, 20).map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-3 p-4 text-sm">
                <span>
                  {formatDateTime(b.startsAt, host.timezone)} · {b.guestName}
                </span>
                <span
                  className={
                    b.status === "cancelled"
                      ? "rounded-full bg-red-50 px-2 py-0.5 text-xs text-red-700"
                      : "rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600"
                  }
                >
                  {b.status === "cancelled" ? "Cancelled" : "Completed"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-4">
      <div className="card h-28 animate-pulse bg-slate-100" />
      <div className="card h-48 animate-pulse bg-slate-100" />
    </div>
  );
}
