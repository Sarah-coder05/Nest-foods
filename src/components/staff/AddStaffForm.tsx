"use client";

import { useActionState, useState } from "react";
import { createStaffMember, type CreateStaffState } from "@/lib/actions/staff";
import { FormError, inputClass, submitClass } from "@/components/auth/fields";
import { IssuedPassword } from "./IssuedPassword";

const initial: CreateStaffState = { status: "idle" };

/** "Add a staff member" card from the design. */
export function AddStaffForm() {
  const [state, action, pending] = useActionState(createStaffMember, initial);
  const [dismissed, setDismissed] = useState<CreateStaffState | null>(null);
  const values = state.status === "error" ? state.values : undefined;

  return (
    <section className="flex flex-col gap-4 rounded-[18px] border border-line bg-white p-4 md:p-5">
      <h2 className="text-lg font-bold">Add a staff member</h2>

      {state.status === "created" && dismissed !== state ? (
        <IssuedPassword
          issued={state.issued}
          heading={`Login created for ${state.issued.name}`}
          onDone={() => setDismissed(state)}
        />
      ) : (
        <form action={action} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="staff-name" className="text-sm font-semibold">Full name</label>
            <input
              id="staff-name"
              name="name"
              required
              defaultValue={values?.name}
              placeholder="e.g. Ngozi E."
              autoComplete="off"
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="staff-phone" className="text-sm font-semibold">Phone number</label>
            <input
              id="staff-phone"
              name="phone"
              type="tel"
              inputMode="tel"
              required
              defaultValue={values?.phone}
              placeholder="080 0000 0000"
              autoComplete="off"
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="staff-email" className="text-sm font-semibold">
              Email <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              id="staff-email"
              name="email"
              type="email"
              inputMode="email"
              defaultValue={values?.email}
              placeholder="So they can reset a forgotten password"
              autoComplete="off"
              autoCapitalize="none"
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="staff-role" className="text-sm font-semibold">Role</label>
            <select
              id="staff-role"
              name="role"
              defaultValue={values?.role ?? "admin"}
              className={`${inputClass} bg-white`}
            >
              <option value="admin">Admin (sales staff)</option>
              <option value="super_admin">Super admin (owner)</option>
            </select>
          </div>
          <p className="text-sm text-muted">
            They get a temporary password, which you send them on WhatsApp. They set their own when
            they first sign in.
          </p>
          <FormError message={state.status === "error" ? state.message : null} />
          <button type="submit" disabled={pending} className={submitClass}>
            {pending ? "Creating login" : "Create login"}
          </button>
        </form>
      )}
    </section>
  );
}
