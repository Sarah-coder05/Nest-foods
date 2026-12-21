import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/AuthCard";
import { ChangeMyPasswordForm } from "@/components/auth/ChangeMyPasswordForm";
import { requireStaff, staffHome } from "@/lib/auth";

export const metadata: Metadata = { title: "Change my password" };

export default function ChangeMyPasswordPage() {
  return (
    <AuthCard title="Change my password" intro="You'll need your current password.">
      <Suspense fallback={<p className="text-center text-sm text-muted">Loading</p>}>
        <SignedIn />
      </Suspense>
    </AuthCard>
  );
}

async function SignedIn() {
  const staff = await requireStaff();
  return (
    <>
      <ChangeMyPasswordForm />
      <Link href={staffHome(staff)} className="text-center text-sm font-semibold text-muted underline">
        Cancel
      </Link>
    </>
  );
}
