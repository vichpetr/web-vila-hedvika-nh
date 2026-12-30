import { getDB } from "@/lib/cloudflare";
import { isLang } from "@/lib/site";
import { withdrawOpenTracking } from "@vila-hedvika/shared";

export const dynamic = "force-dynamic";

/** Withdraws the consent to tracking opened e-mails. The token from the e-mail is the only key. */
export async function POST(request: Request) {
  const form = await request.formData();
  const token = String(form.get("token") ?? "");
  const lang = String(form.get("lang") ?? "");
  const db = getDB();
  let result = "error";
  try {
    if (db && await withdrawOpenTracking(db, token)) result = "done";
  } catch (error) {
    console.error("Email tracking withdrawal error:", error);
  }
  return new Response(null, {
    status: 303,
    headers: { Location: `/${isLang(lang) ? lang : "cs"}/email-tracking/${encodeURIComponent(token)}?result=${result}` },
  });
}
