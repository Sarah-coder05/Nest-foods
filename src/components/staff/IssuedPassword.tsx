"use client";

import { useState } from "react";
import type { IssuedPassword as Issued } from "@/lib/actions/staff";
import { whatsappLink } from "@/lib/whatsapp";

/**
 * The temporary password, shown once after creating a login or resetting it.
 * The super admin sends it on WhatsApp (free) instead of by SMS (paid).
 */
export function IssuedPassword({
  issued,
  heading,
  onDone,
}: {
  issued: Issued;
  heading: string;
  onDone: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const signInUrl =
    typeof window === "undefined" ? "/admin/sign-in" : `${window.location.origin}/admin/sign-in`;
  const how = issued.phone ? "your phone number" : "your email";
  const message =
    `Hello ${issued.name.split(" ")[0]}, here is your Nest Food staff login.\n\n` +
    `Sign in at ${signInUrl} with ${how} and this temporary password:\n${issued.password}\n\n` +
    `You will choose your own password when you sign in. Please don't share it.`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(issued.password);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div role="status" className="flex flex-col gap-3 rounded-[14px] border-2 border-leaf bg-leaf-soft p-4">
      <p className="font-semibold text-leaf">{heading}</p>
      <div>
        <div className="text-sm text-muted">Temporary password for {issued.name}</div>
        <div className="font-mono text-2xl font-bold tracking-wide select-all">{issued.password}</div>
      </div>
      <p className="text-sm text-muted">
        It is shown only now. {issued.name.split(" ")[0]} must choose their own password when they sign in.
      </p>
      <div className="flex flex-wrap gap-2">
        {issued.phone && (
          <a
            href={whatsappLink(issued.phone, message)}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-11 items-center rounded-[10px] bg-whatsapp px-4 font-semibold text-white"
          >
            Send on WhatsApp
          </a>
        )}
        <button
          type="button"
          onClick={copy}
          className="min-h-11 cursor-pointer rounded-[10px] border border-line-strong bg-white px-4 font-semibold"
        >
          {copied ? "Copied" : "Copy password"}
        </button>
        <button
          type="button"
          onClick={onDone}
          className="min-h-11 cursor-pointer rounded-[10px] px-3 font-semibold text-muted underline"
        >
          Done
        </button>
      </div>
    </div>
  );
}
