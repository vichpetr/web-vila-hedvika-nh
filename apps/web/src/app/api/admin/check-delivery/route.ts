import { getRuntime } from "@/lib/cloudflare";
import { validateRequest } from "@/lib/auth-next";
import { isMailerConfigured } from "@vila-hedvika/shared/mailer";
import { processDeliveryReports } from "@vila-hedvika/shared/delivery-reports";

export const dynamic = "force-dynamic";

/** Looks for returned e-mails right away; the cron worker does the same every hour. */
export async function POST() {
  const { user } = await validateRequest();
  if (!user || user.role !== 'admin') return new Response(null, { status: 401 });

  const { env } = getRuntime();
  if (!env.DB || !isMailerConfigured(env)) {
    return Response.json({ message: 'Chybí přístup ke schránce (SMTP_PASSWORD).' }, { status: 503 });
  }
  try {
    return Response.json({ updated: await processDeliveryReports(env, env.DB) });
  } catch (error: any) {
    console.error('Delivery check error:', error);
    return Response.json({ message: error.message }, { status: 502 });
  }
}
