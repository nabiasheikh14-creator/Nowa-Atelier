import { Resend } from "resend";

/** Sends a plain email through Resend, if it is configured. Returns false when it isn't. */
export function emailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

export async function sendEmail(to: string | null, subject: string, text: string, html?: string): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || !to) return false;
  const from = process.env.RESEND_FROM || "The Library <onboarding@resend.dev>";
  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({ from, to, subject, text, ...(html ? { html } : {}) });
  if (error) {
    console.error("Resend failed", error);
    return false;
  }
  return true;
}
