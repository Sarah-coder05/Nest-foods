import type { Metadata } from "next";
import { AuthCard } from "@/components/auth/AuthCard";
import { SignInForm } from "@/components/auth/SignInForm";

export const metadata: Metadata = { title: "Staff sign in" };

export default function SignInPage() {
  return (
    <AuthCard title="Staff sign in" intro="For Nest Food sales staff and owners">
      <SignInForm />
    </AuthCard>
  );
}
