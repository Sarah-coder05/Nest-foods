import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/AuthCard";
import { ChangePasswordForm } from "@/components/auth/ChangePasswordForm";
import { requireStaff } from "@/lib/auth";

export const metadata: Metadata = { title: "Choose your password" };

export default function ChangePasswordPage() {
  return (
    <AuthCard
      title="Choose your password"
      intro="Replace your temporary password with one only you know."
    >
      <Suspense fallback={<p className="text-center text-sm text-muted">Loading</p>}>
        <SignedInOnly>
          <ChangePasswordForm />
        </SignedInOnly>
      </Suspense>
    </AuthCard>
  );
}

async function SignedInOnly({ children }: { children: React.ReactNode }) {
  await requireStaff({ allowTemporaryPassword: true });
  return children;
}
