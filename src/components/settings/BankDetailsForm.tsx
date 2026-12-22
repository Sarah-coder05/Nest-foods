"use client";

import { useActionState } from "react";
import { FormError, inputClass, submitClass } from "@/components/auth/fields";
import { saveBankDetails, type SettingsState } from "@/lib/actions/settings";

const initial: SettingsState = { status: "idle" };

/** The account customers pay into for online orders. */
export function BankDetailsForm({
  bankName,
  accountName,
  accountNumber,
}: {
  bankName: string;
  accountName: string;
  accountNumber: string;
}) {
  const [state, action, pending] = useActionState(saveBankDetails, initial);

  return (
    <section className="flex flex-col gap-4 rounded-[18px] border border-line bg-white p-4 md:p-5">
      <div>
        <h2 className="text-lg font-bold">Bank account for online orders</h2>
        <p className="text-sm text-muted">
          Customers see this after they order, and pay into it. Online checkout opens once it is saved;
          until then customers order on WhatsApp.
        </p>
      </div>
      <form action={action} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="bank-name" className="text-sm font-semibold">Bank</label>
          <input id="bank-name" name="bankName" defaultValue={bankName} placeholder="e.g. Moniepoint" className={inputClass} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="account-name" className="text-sm font-semibold">Account name</label>
          <input id="account-name" name="accountName" defaultValue={accountName} className={inputClass} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="account-number" className="text-sm font-semibold">Account number</label>
          <input
            id="account-number"
            name="accountNumber"
            defaultValue={accountNumber}
            inputMode="numeric"
            maxLength={13}
            placeholder="10 digits"
            className={inputClass}
          />
        </div>
        <FormError message={state.status === "error" ? state.message : null} />
        {state.status === "saved" && <p role="status" className="text-sm font-semibold text-leaf">Saved.</p>}
        <button type="submit" disabled={pending} className={submitClass}>
          {pending ? "Saving" : "Save bank details"}
        </button>
      </form>
    </section>
  );
}
