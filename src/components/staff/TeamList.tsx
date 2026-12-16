"use client";

import { useState, useTransition } from "react";
import {
  resetStaffPassword,
  setStaffActive,
  setStaffPermission,
  type IssuedPassword as Issued,
} from "@/lib/actions/staff";
import type { TeamMember } from "@/lib/data/staff";
import { FormError } from "@/components/auth/fields";
import { IssuedPassword } from "./IssuedPassword";

type Member = TeamMember & { phoneLabel: string };

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

/** "Team" card from the design: role, reset password, login on/off, and per-person switches. */
export function TeamList({ team, myId }: { team: Member[]; myId: string }) {
  const [pending, start] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [issued, setIssued] = useState<Issued | null>(null);
  const [error, setError] = useState<string | null>(null);

  function run(id: string, action: () => Promise<{ ok: boolean; message?: string; issued?: Issued }>) {
    setError(null);
    setBusyId(id);
    start(async () => {
      const res = await action();
      if (!res.ok) setError(res.message ?? "Something went wrong.");
      if (res.ok && res.issued) setIssued(res.issued);
      setBusyId(null);
    });
  }

  return (
    <section className="flex flex-col gap-3 rounded-[18px] border border-line bg-white p-4 md:p-5">
      <h2 className="text-lg font-bold">Team</h2>
      {issued && (
        <IssuedPassword issued={issued} heading="Password reset" onDone={() => setIssued(null)} />
      )}
      <FormError message={error} />

      <ul>
        {team.map((m) => {
          const busy = pending && busyId === m.id;
          const isMe = m.id === myId;
          return (
            <li key={m.id} className="flex flex-col gap-3 border-t border-line py-3.5">
              <div className="flex flex-wrap items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex size-10 flex-none items-center justify-center rounded-full bg-tint text-sm font-bold text-palm-hover"
                >
                  {initials(m.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className={`font-semibold ${m.active ? "" : "text-muted line-through"}`}>
                      {m.name}
                    </span>
                    <span className="rounded-full bg-leaf-pill px-2 py-0.5 text-xs font-semibold text-leaf">
                      {m.role === "super_admin" ? "Super admin" : "Admin"}
                    </span>
                    {isMe && <span className="text-xs text-muted">You</span>}
                    {m.active && m.mustChangePassword && (
                      <span className="text-xs text-muted">Has not signed in yet</span>
                    )}
                  </div>
                  <div className="truncate text-sm text-muted">{m.phoneLabel || m.email}</div>
                </div>

                {!isMe && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busy || !m.active}
                      onClick={() => run(m.id, () => resetStaffPassword(m.id))}
                      className="min-h-11 cursor-pointer px-2 text-sm font-semibold text-palm hover:text-palm-hover disabled:cursor-default disabled:opacity-50"
                    >
                      Reset password
                    </button>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={m.active}
                      aria-label={`Login for ${m.name}`}
                      disabled={busy}
                      onClick={() => run(m.id, () => setStaffActive(m.id, !m.active))}
                      className={`min-h-11 min-w-[104px] cursor-pointer rounded-full px-4 text-sm font-semibold disabled:opacity-60 ${
                        m.active
                          ? "bg-leaf text-white"
                          : "border border-line-strong bg-disabled text-muted"
                      }`}
                    >
                      {m.active ? "Login on" : "Login off"}
                    </button>
                  </div>
                )}
              </div>

              {m.role === "admin" && m.active && (
                <div className="flex flex-wrap gap-2 pl-[52px]">
                  <Toggle
                    label="Can record stock in"
                    checked={m.canRecordStockIn}
                    disabled={busy}
                    onChange={(v) => run(m.id, () => setStaffPermission(m.id, "stock_in", v))}
                  />
                  <Toggle
                    label="Can record expenses"
                    checked={m.canRecordExpenses}
                    disabled={busy}
                    onChange={(v) => run(m.id, () => setStaffPermission(m.id, "expenses", v))}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Toggle({
  label,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  checked: boolean;
  disabled: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label
      className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-[10px] border px-3 text-sm ${
        checked ? "border-leaf bg-leaf-pill font-semibold text-leaf" : "border-line-strong text-muted"
      }`}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="size-4 accent-[var(--color-leaf)]"
      />
      {label}
    </label>
  );
}
