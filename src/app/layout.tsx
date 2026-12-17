import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ClerkProvider, Show, SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";
import { GeistSans } from "geist/font/sans";
import "./globals.css";

export const metadata: Metadata = {
  title: "SlotSync",
  description: "Share a link, let people book time with you. Time zones handled.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${GeistSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">
        <ClerkProvider>
          <header className="border-b border-slate-200 bg-white">
            <nav className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
              <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
                <span className="grid size-8 place-items-center rounded-lg bg-indigo-600 text-sm text-white">
                  S
                </span>
                SlotSync
              </Link>
              {/* Auth state is per-request, so it streams in behind a Suspense boundary */}
              <Suspense fallback={<div className="h-8 w-24" />}>
                <div className="flex items-center gap-3">
                  <Show when="signed-out">
                    <SignInButton>
                      <button className="btn-ghost">Sign in</button>
                    </SignInButton>
                    <SignUpButton>
                      <button className="btn-primary">Get started</button>
                    </SignUpButton>
                  </Show>
                  <Show when="signed-in">
                    <Link href="/dashboard" className="btn-ghost">
                      Dashboard
                    </Link>
                    <UserButton />
                  </Show>
                </div>
              </Suspense>
            </nav>
          </header>
          <main className="flex-1">{children}</main>
        </ClerkProvider>
      </body>
    </html>
  );
}
