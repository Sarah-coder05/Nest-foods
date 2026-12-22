"use client";

import { useActionState, useState } from "react";
import type { DeliveryArea } from "@/types";
import { FormError, inputClass } from "@/components/auth/fields";
import { saveDeliveryArea, type SettingsState } from "@/lib/actions/settings";
import { formatNaira } from "@/lib/money";

const initial: SettingsState = { status: "idle" };

/** Delivery areas and fees customers choose from at checkout. */
export function DeliveryAreas({ areas }: { areas: DeliveryArea[] }) {
  return (
    <section className="flex flex-col gap-3 rounded-[18px] border border-line bg-white p-4 md:p-5">
      <div>
        <h2 className="text-lg font-bold">Delivery areas and fees</h2>
        <p className="text-sm text-muted">
          Customers choose one at checkout and the fee is added to their order. With no areas, checkout offers
          pickup only. Switch an area off to stop offering it.
        </p>
      </div>
      <ul className="flex flex-col">
        {areas.map((a) => (
          <AreaRow key={a.id} area={a} />
        ))}
      </ul>
      <AreaForm />
    </section>
  );
}

function AreaRow({ area }: { area: DeliveryArea }) {
  const [editing, setEditing] = useState(false);
  if (editing) {
    return (
      <li className="border-t border-line py-3">
        <AreaForm area={area} onDone={() => setEditing(false)} />
      </li>
    );
  }
  return (
    <li className="flex items-center justify-between gap-3 border-t border-line py-2.5">
      <div>
        <div className={`font-semibold ${area.active ? "" : "text-muted line-through"}`}>{area.name}</div>
        <div className="text-sm text-muted">
          {area.feeKobo === 0 ? "Free delivery" : formatNaira(area.feeKobo)}
          {!area.active && " · switched off"}
        </div>
      </div>
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="min-h-11 cursor-pointer rounded-[10px] border border-line-strong bg-white px-4 text-sm font-semibold hover:border-ink"
      >
        Change
      </button>
    </li>
  );
}

function AreaForm({ area, onDone }: { area?: DeliveryArea; onDone?: () => void }) {
  const [state, action, pending] = useActionState(async (prev: SettingsState, form: FormData) => {
    const result = await saveDeliveryArea(prev, form);
    if (result.status === "saved") onDone?.();
    return result;
  }, initial);
  // React clears the form after each save, ready for the next area.
  return (
    <form
      action={action}
      className="flex flex-col gap-2 border-t border-line pt-3"
    >
      {area && <input type="hidden" name="id" value={area.id} />}
      {!area && <h3 className="text-[15px] font-semibold">Add an area</h3>}
      <div className="flex flex-wrap gap-2">
        <input
          name="name"
          aria-label="Area name"
          defaultValue={area?.name}
          placeholder="e.g. Karshi"
          required
          className={`${inputClass} min-w-[150px] flex-[2]`}
        />
        <input
          name="fee"
          aria-label="Delivery fee in Naira"
          defaultValue={area ? String(area.feeKobo / 100) : ""}
          placeholder="Fee, e.g. 1500"
          inputMode="numeric"
          required
          className={`${inputClass} min-w-[110px] flex-1`}
        />
      </div>
      {area && (
        <label className="flex min-h-11 items-center gap-2 text-[15px]">
          <input type="checkbox" name="active" value="on" defaultChecked={area.active} className="size-4 accent-leaf" />
          Offer this area at checkout
          <input type="hidden" name="active" value="off" />
        </label>
      )}
      <FormError message={state.status === "error" ? state.message : null} />
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={pending}
          className="flex min-h-11 cursor-pointer items-center rounded-[10px] bg-leaf px-4 font-semibold text-white hover:brightness-110 disabled:opacity-70"
        >
          {pending ? "Saving" : area ? "Save" : "Add area"}
        </button>
        {area && (
          <button
            type="button"
            onClick={onDone}
            className="min-h-11 cursor-pointer rounded-[10px] border border-line-strong bg-white px-4 font-semibold hover:border-ink"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
