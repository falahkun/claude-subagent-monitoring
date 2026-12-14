import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { SignInForm } from "@/features/auth/components/sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage() {
  const user = await getSessionUser();
  if (user) redirect("/dashboard");

  return (
    <AuthShell
      title="Back on the floor."
      subtitle="Sign in to see your stations, live tasks and the agents currently on shift."
      footer={
        <>
          First time here?{" "}
          <Link href="/sign-up" className="text-lime hover:underline">
            Create your station
          </Link>
        </>
      }
    >
      <SignInForm />
    </AuthShell>
  );
}
