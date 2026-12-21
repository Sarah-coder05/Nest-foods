"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signIn, type FormState } from "@/lib/actions/auth";
import { FormError, inputClass, submitClass } from "./fields";

const initial: FormState = { error: null };

export function SignInForm() {
  const [state, action, pending] = useActionState(signIn, initial);

  return (
    <form action={action} className="flex flex-col gap-4">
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
      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="text-sm font-semibold">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          placeholder="Your password"
          autoComplete="current-password"
          className={inputClass}
        />
      </div>

      <FormError message={state.error} />

      <button type="submit" disabled={pending} className={submitClass}>
        {pending ? "Signing in" : "Sign in"}
      </button>
      <Link
        href="/admin/forgot-password"
        className="flex min-h-11 items-center justify-center text-sm font-semibold text-palm underline"
      >
        Forgot your password?
      </Link>
    </form>
  );
}
