import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getConfirmedBookingsFrom, getHostByUsername, getWindows } from "@/lib/data";
import { generateSlots } from "@/lib/slots";
import { BookingWidget } from "./booking-widget";

export default function BookingPage({ params }: PageProps<"/[username]">) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Suspense fallback={<div className="card h-[28rem] animate-pulse bg-slate-100" />}>
        <BookingContent params={params} />
      </Suspense>
    </div>
  );
}

async function BookingContent({ params }: { params: PageProps<"/[username]">["params"] }) {
  await connection(); // slots depend on the current time, so render per request
  const { username } = await params;
  const host = await getHostByUsername(username);
  if (!host) notFound();

  const now = new Date();
  const [windows, booked] = await Promise.all([
    getWindows(host.id),
    getConfirmedBookingsFrom(host.id, now),
  ]);

  const slots = generateSlots({
    timezone: host.timezone,
    windows,
    slotMinutes: host.slotMinutes,
    now,
    booked: booked.map((b) => b.startsAt),
  });

  return (
    <BookingWidget
      username={host.username}
      hostName={host.displayName}
      hostTimezone={host.timezone}
      slotMinutes={host.slotMinutes}
      slots={slots.map((s) => s.toISOString())}
    />
  );
}
