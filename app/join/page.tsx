import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { JoinForm } from "@/components/rooms/JoinForm";
import { safeNext } from "@/lib/safe-next";
import { hasDatabase } from "@/lib/db";
import { currentViewer } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Make your room · The Library" };

export default async function JoinPage({ searchParams }: { searchParams: Promise<{ mode?: string; next?: string }> }) {
  const { mode, next } = await searchParams;
  const back = safeNext(next);
  const viewer = hasDatabase() ? await currentViewer().catch(() => null) : null;
  if (viewer?.handle) redirect(back ?? `/@${viewer.handle}`);
  return (
    <main className="paper-page">
      <section className="paper-card join">
        <p className="kicker">The Library</p>
        <h1>A room for your books.</h1>
        <p>Shelve what you own, say what you thought of it, and let people look around. Bring your Goodreads library over in a minute.</p>
        {hasDatabase() ? <JoinForm initialMode={mode === "signin" ? "back" : "new"} next={back} /> : <p className="form-error">Rooms aren&apos;t open on this site yet.</p>}
      </section>
    </main>
  );
}
