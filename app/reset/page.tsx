import type { Metadata } from "next";
import { ResetForm } from "@/components/rooms/PasswordResetForms";
import { hasDatabase } from "@/lib/db";
import { resetLinkValid } from "@/lib/password-reset";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Choose a new password · The Library", referrer: "no-referrer" };

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const token = typeof (await searchParams).token === "string" ? (await searchParams).token!.slice(0, 100) : "";
  const valid = hasDatabase() && token ? await resetLinkValid(token).catch(() => false) : false;
  return (
    <main className="paper-page">
      <section className="paper-card join">
        <p className="kicker">The Library</p>
        {valid ? (
          <>
            <h1>Choose a new password.</h1>
            <ResetForm token={token} />
          </>
        ) : (
          <>
            <h1>This link has run out.</h1>
            <p>Reset links work once, for an hour. Ask for a fresh one and use the newest email.</p>
            <p><a className="ink-button" href="/forgot">Send a new link</a></p>
          </>
        )}
      </section>
    </main>
  );
}
