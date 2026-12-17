import { SignIn } from "@clerk/nextjs";
import { Suspense } from "react";

export default function SignInPage() {
  return (
    <div className="flex justify-center py-16">
      {/* Clerk reads the URL at runtime, so it streams in behind a boundary */}
      <Suspense fallback={<div className="card h-96 w-full max-w-sm animate-pulse bg-slate-100" />}>
        <SignIn />
      </Suspense>
    </div>
  );
}
