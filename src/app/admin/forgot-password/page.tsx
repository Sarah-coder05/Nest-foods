import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth/AuthCard";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = { title: "Forgot your password?" };

type Props = { searchParams: Promise<{ error?: string | string[] }> };

export default function ForgotPasswordPage({ searchParams }: Props) {
  return (
    <AuthCard
      title="Forgot your password?"
      intro="We'll email you a link to choose a new one."
    >
      <Suspense fallback={<ForgotPasswordForm linkExpired={false} />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

async function Form({ searchParams }: Props) {
  const { error } = await searchParams;
  return <ForgotPasswordForm linkExpired={error === "expired"} />;
}
