import Link from "next/link";

const features = [
  {
    title: "Set your hours once",
    body: "Pick the days and times you're free. SlotSync turns them into bookable 30-minute slots.",
  },
  {
    title: "Share one link",
    body: "Send slotsync.app/your-name. Guests pick a time without creating an account.",
  },
  {
    title: "Time zones handled",
    body: "Guests see every slot in their own time zone, including across daylight saving changes.",
  },
];

export default function Home() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-20">
      <section className="mx-auto max-w-2xl text-center">
        <p className="mb-4 inline-block rounded-full bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-700">
          Scheduling without the back-and-forth
        </p>
        <h1 className="text-4xl font-bold tracking-tight text-balance sm:text-5xl">
          Let people book time with you in a few clicks
        </h1>
        <p className="mt-5 text-lg text-slate-600 text-pretty">
          Share your booking link, and guests pick an open slot in their own time zone. No more
          &quot;does 3 PM your time work?&quot; emails.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/dashboard" className="btn-primary px-6 py-3 text-base">
            Create your booking page
          </Link>
        </div>
      </section>

      <section className="mt-20 grid gap-4 sm:grid-cols-3">
        {features.map((f, i) => (
          <div key={f.title} className="card p-6">
            <div className="mb-3 grid size-8 place-items-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700">
              {i + 1}
            </div>
            <h2 className="font-semibold">{f.title}</h2>
            <p className="mt-2 text-sm text-slate-600">{f.body}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
