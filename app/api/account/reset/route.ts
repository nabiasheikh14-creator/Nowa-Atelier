import { fail, readJson } from "@/lib/api";
import { hasDatabase } from "@/lib/db";
import { resetPassword } from "@/lib/password-reset";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { roomById } from "@/lib/rooms";
import { sameOrigin, startSession } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Sets a new password from an emailed link, then signs you in. */
export async function POST(request: Request) {
  if (!hasDatabase()) return fail(503, "Rooms aren't open yet on this site.");
  if (!sameOrigin(request)) return fail(403, "That request didn't come from The Library.");
  if (!rateLimit(clientKey(request, "reset"), 10, 15 * 60 * 1000).ok) return fail(429, "Too many tries. Wait a few minutes, then try again.");
  const body = await readJson<Record<string, unknown>>(request);
  const token = typeof body?.token === "string" ? body.token.slice(0, 100) : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (password.length < 8) return fail(400, "Use at least 8 characters.");
  if (password.length > 200) return fail(400, "That password is too long.");
  const userId = token ? await resetPassword(token, password) : null;
  if (!userId) return fail(410, "This link has expired or was already used. Ask for a new one.");
  await startSession(userId);
  const room = await roomById(userId);
  return Response.json({ handle: room?.handle ?? null });
}
