"use client";

import { useActionState } from "react";
import { changeMyPassword, type FormState } from "@/lib/actions/auth";
import { FormError, inputClass, submitClass } from "./fields";

const initial: FormState = { error: null };

export function ChangeMyPasswordForm() {
  const [state, action, pending] = useActionState(changeMyPassword, initial);

  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="current" className="text-sm font-semibold">Current password</label>
        <input id="current" name="current" type="password" required autoComplete="current-password" className={inputClass} />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="text-sm font-semibold">New password</label>
        <input id="password" name="password" type="password" required minLength={8} placeholder="At least 8 characters" autoComplete="new-password" className={inputClass} />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="confirm" className="text-sm font-semibold">Type the new password again</label>
        <input id="confirm" name="confirm" type="password" required minLength={8} autoComplete="new-password" className={inputClass} />
      </div>
      <FormError message={state.error} />
      <button type="submit" disabled={pending} className={submitClass}>
        {pending ? "Saving" : "Change my password"}
      </button>
    </form>
  );
}
