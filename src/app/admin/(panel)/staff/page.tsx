import type { Metadata } from "next";
import { AddStaffForm } from "@/components/staff/AddStaffForm";
import { StaffTills } from "@/components/staff/StaffTills";
import { TeamList } from "@/components/staff/TeamList";
import { requireSuperAdmin } from "@/lib/auth";
import { displayPhone, getStaffPage } from "@/lib/data/staff";

export const metadata: Metadata = { title: "Staff" };

/** Super admin: staff logins and today's takings per person. */
export default async function StaffPage() {
  const me = await requireSuperAdmin();
  const { team, tills } = await getStaffPage();

  return (
    <div className="mx-auto flex max-w-[1060px] flex-col gap-4 px-4 py-6 md:gap-5 md:px-7 md:py-8">
      <div>
        <h1 className="font-display text-[28px] leading-tight font-extrabold md:text-[32px]">Staff</h1>
        <p className="text-[15px] text-muted">
          Each sales person has their own login and sees only their own sales.
        </p>
      </div>

      <StaffTills tills={tills} />

      <div className="grid items-start gap-4 md:gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <TeamList team={team.map((m) => ({ ...m, phoneLabel: displayPhone(m.phone) }))} myId={me.id} />
        <AddStaffForm />
      </div>
    </div>
  );
}
