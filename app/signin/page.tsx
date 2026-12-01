import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { JoinForm } from "@/components/rooms/JoinForm";
import { safeNext } from "@/lib/safe-next";
import { hasDatabase } from "@/lib/db";
import { currentViewer } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sign in · The Library" };

/** The same card as /join, opened on the sign-in side. */
export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const back = safeNext((await searchParams).next);
  const viewer = hasDatabase() ? await currentViewer().catch(() => null) : null;
  if (viewer?.handle) redirect(back ?? `/@${viewer.handle}`);
  return (
    <main className="paper-page">
      <section className="paper-card join">
        <p className="kicker">The Library</p>
        <h1>Welcome back.</h1>
        <p>Sign in to get back to your room, your books and your borrow requests.</p>
        {hasDatabase() ? <JoinForm initialMode="back" next={back} /> : <p className="form-error">Rooms aren&apos;t open on this site yet.</p>}
      </section>
    </main>
  );
}
