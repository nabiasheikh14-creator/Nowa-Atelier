import { createHash, randomBytes } from "node:crypto";
import { sql } from "./db";
import { sendEmail } from "./mail";
import { hashPassword } from "./session";

const LINK_MINUTES = 60;

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

/** Where reset links point. A fixed address, never the request's Host header. */
export function siteUrl(request: Request): string {
  const configured = process.env.SITE_URL?.replace(/\/$/, "");
  if (configured) return configured;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return new URL(request.url).origin;
}

/**
 * Emails a one-time reset link if the address belongs to an account. Says nothing either
 * way, so the form can't be used to find out who has a room.
 */
export async function sendResetLink(email: string, origin: string): Promise<void> {
  const [user] = await sql()<{ id: string; email: string }[]>`select id, email from users where email = ${email}`;
  if (!user) return;
  // An older unused link stops working when a new one is asked for.
  await sql()`delete from password_resets where user_id = ${user.id} and used_at is null`;
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + LINK_MINUTES * 60_000);
  await sql()`insert into password_resets (token_hash, user_id, expires_at) values (${hash(token)}, ${user.id}, ${expires})`;
  const link = `${origin}/reset?token=${token}`;
  if (process.env.NODE_ENV === "development") console.log(`[dev] password reset link: ${link}`);
  const text = [
    "Someone asked to reset the password for your room on The Library.",
    "",
    `Choose a new password here (the link works once, for the next ${LINK_MINUTES} minutes):`,
    link,
    "",
    "If that wasn't you, ignore this email. Your password hasn't changed.",
  ].join("\n");
  const html = `<div style="font-family:Georgia,serif;font-size:16px;line-height:1.55;color:#1e1a16;max-width:480px">
<p>Someone asked to reset the password for your room on The Library.</p>
<p><a href="${link}" style="display:inline-block;padding:12px 20px;background:#1e1a16;color:#f6f1e6;text-decoration:none;border-radius:999px">Choose a new password</a></p>
<p style="color:#5a5047;font-size:14px">The link works once, for the next ${LINK_MINUTES} minutes. If that wasn't you, ignore this email. Your password hasn't changed.</p>
</div>`;
  await sendEmail(user.email, "Reset your password · The Library", text, html);
}

/** Whether a reset link can still be used, for showing the form or a "this link has expired" note. */
export async function resetLinkValid(token: string): Promise<boolean> {
  if (!token) return false;
  const [row] = await sql()<{ ok: boolean }[]>`
    select true as ok from password_resets where token_hash = ${hash(token)} and used_at is null and expires_at > now()`;
  return Boolean(row);
}

/**
 * Sets the new password and uses up the link. Signs the account out everywhere else, since a
 * reset often means someone else might know the old password. Returns the user id, or null.
 */
export async function resetPassword(token: string, password: string): Promise<string | null> {
  const passwordHash = await hashPassword(password);
  return sql().begin(async (tx) => {
    const [row] = await tx<{ user_id: string }[]>`
      update password_resets set used_at = now()
      where token_hash = ${hash(token)} and used_at is null and expires_at > now()
      returning user_id`;
    if (!row) return null;
    await tx`update users set password_hash = ${passwordHash} where id = ${row.user_id}`;
    await tx`delete from sessions where user_id = ${row.user_id}`;
    await tx`delete from password_resets where user_id = ${row.user_id} and used_at is null`;
    return row.user_id;
  });
}
