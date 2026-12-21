"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordReset, type ResetRequestState } from "@/lib/actions/auth";
import { FormError, inputClass, submitClass } from "./fields";

const initial: ResetRequestState = { status: "idle", message: null };

export function ForgotPasswordForm({ linkExpired }: { linkExpired: boolean }) {
  const [state, action, pending] = useActionState(requestPasswordReset, initial);

  if (state.status === "sent") {
    return (
      <div className="flex flex-col gap-4">
        <p role="status" className="rounded-[10px] bg-leaf-soft px-3 py-3 text-[15px] leading-[1.5] text-leaf">
          {state.message}
        </p>
        <Link href="/admin/sign-in" className="text-center font-semibold text-palm underline">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      {linkExpired && (
        <FormError message="That reset link has expired or was already used. Ask for a new one below." />
      )}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="identifier" className="text-sm font-semibold">
          Phone number or email
        </label>
        <input
          id="identifier"
          name="identifier"
          type="text"
          inputMode="email"
          required
          placeholder="080 0000 0000"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          className={inputClass}
        />
      </div>
      <FormError message={state.status === "error" ? state.message : null} />
      <button type="submit" disabled={pending} className={submitClass}>
        {pending ? "Sending" : "Email me a reset link"}
      </button>
      <p className="text-center text-sm text-muted">
        No email on your login? Ask a super admin to reset your password.{" "}
        <Link href="/admin/sign-in" className="font-semibold text-palm underline">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}
