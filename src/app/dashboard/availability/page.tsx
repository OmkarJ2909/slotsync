import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getCurrentHost, getWindows } from "@/lib/data";
import { zoneName } from "@/lib/format";
import { AvailabilityForm } from "./availability-form";

export default function AvailabilityPage() {
  return (
    <Suspense fallback={<div className="card h-96 animate-pulse bg-slate-100" />}>
      <AvailabilityContent />
    </Suspense>
  );
}

async function AvailabilityContent() {
  const host = await getCurrentHost();
  if (!host) redirect("/dashboard"); // finish onboarding first

  const windows = await getWindows(host.id);

  return (
    <div className="card p-6">
      <h2 className="font-semibold">Weekly hours</h2>
      <p className="mt-1 text-sm text-slate-600">
        In your time zone: {zoneName(host.timezone)} ({host.timezone}). Guests will see these converted to
        theirs.
      </p>
      <AvailabilityForm
        initial={windows.map((w) => ({
          dayOfWeek: w.dayOfWeek,
          startMinute: w.startMinute,
          endMinute: w.endMinute,
        }))}
      />
    </div>
  );
}
