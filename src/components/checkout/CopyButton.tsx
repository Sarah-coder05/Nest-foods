"use client";

import { useState } from "react";

/** Small "Copy" button for account numbers and amounts. */
export function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={`Copy ${label}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          // Clipboard blocked: the number is on screen to copy by hand.
        }
      }}
      className="min-h-11 cursor-pointer rounded-[10px] border border-line-strong bg-white px-3 text-sm font-semibold hover:border-ink"
    >
      {copied ? "Copied" : "Copy"}
    </button>
  );
}
