import { fail, readJson, text } from "@/lib/api";
import { hasDatabase } from "@/lib/db";
import { emailConfigured } from "@/lib/mail";
import { sendResetLink, siteUrl } from "@/lib/password-reset";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { sameOrigin } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Sends a reset link. Always answers the same way, whether or not the email has a room. */
export async function POST(request: Request) {
  if (!hasDatabase()) return fail(503, "Rooms aren't open yet on this site.");
  if (!sameOrigin(request)) return fail(403, "That request didn't come from The Library.");
  if (!emailConfigured()) return fail(503, "Password reset emails aren't set up on this site yet.");
  const body = await readJson<Record<string, unknown>>(request);
  const email = text(body?.email, 200).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(400, "Enter the email you signed up with.");
  if (!rateLimit(clientKey(request, "forgot"), 5, 15 * 60 * 1000).ok || !rateLimit(`forgot-email:${email}`, 3, 60 * 60 * 1000).ok) {
    return fail(429, "Too many reset emails. Wait a while, then try again.");
  }
  await sendResetLink(email, siteUrl(request)).catch((problem) => console.error("reset link failed", problem));
  return Response.json({ ok: true });
}
