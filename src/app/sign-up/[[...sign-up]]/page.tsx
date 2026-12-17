import { SignUp } from "@clerk/nextjs";
import { Suspense } from "react";

export default function SignUpPage() {
  return (
    <div className="flex justify-center py-16">
      {/* Clerk reads the URL at runtime, so it streams in behind a boundary */}
      <Suspense fallback={<div className="card h-96 w-full max-w-sm animate-pulse bg-slate-100" />}>
        <SignUp forceRedirectUrl="/dashboard" />
      </Suspense>
    </div>
  );
}
