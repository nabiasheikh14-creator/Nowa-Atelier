import type { Metadata } from "next";
import { ForgotForm } from "@/components/rooms/PasswordResetForms";
import { hasDatabase } from "@/lib/db";
import { emailConfigured } from "@/lib/mail";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Forgot your password · The Library" };

export default function ForgotPage() {
  const ready = hasDatabase() && emailConfigured();
  return (
    <main className="paper-page">
      <section className="paper-card join">
        <p className="kicker">The Library</p>
        <h1>Forgot your password?</h1>
        <p>Put in the email you signed up with and we&apos;ll send you a link to choose a new one.</p>
        {ready ? <ForgotForm /> : <p className="form-error">Password reset emails aren&apos;t set up on this site yet.</p>}
      </section>
    </main>
  );
}
