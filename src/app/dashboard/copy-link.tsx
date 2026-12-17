"use client";

import Link from "next/link";
import { useState } from "react";

export function CopyLink({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(window.location.origin + path);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex gap-2">
      <Link href={path} target="_blank" className="btn-outline">
        Preview
      </Link>
      <button onClick={copy} className="btn-primary">
        {copied ? "Copied!" : "Copy link"}
      </button>
    </div>
  );
}
