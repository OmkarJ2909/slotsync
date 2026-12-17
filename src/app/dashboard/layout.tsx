import Link from "next/link";

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-slate-600">Manage your booking page and upcoming meetings.</p>
        </div>
        <nav className="flex gap-1 rounded-lg bg-slate-100 p-1 text-sm">
          <Link href="/dashboard" className="rounded-md px-3 py-1.5 font-medium hover:bg-white">
            Bookings
          </Link>
          <Link href="/dashboard/availability" className="rounded-md px-3 py-1.5 font-medium hover:bg-white">
            Availability
          </Link>
        </nav>
      </div>
      {children}
    </div>
  );
}
