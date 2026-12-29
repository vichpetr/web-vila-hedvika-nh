import { getRuntime } from "@/lib/cloudflare";
import { validateRequest } from "@/lib/auth-next";
import { createBookingToken, logAudit } from "@vila-hedvika/shared";

export const dynamic = "force-dynamic";

/** Days the admin-issued booking link stays valid. */
const LINK_VALIDITY_DAYS = 7;

/**
 * Issues a signed link that lets a guest create a reservation where the public
 * form refuses bookings: inside the short-notice window and out of season.
 */
export async function POST(request: Request) {
  try {
    const { user } = await validateRequest();
    if (!user || user.role !== 'admin') return new Response(null, { status: 401 });

    const runtime = getRuntime();
    const secret = runtime.env.FIO_ENCRYPTION_KEY;
    if (!secret) {
      return Response.json({ message: 'Chybí šifrovací klíč (FIO_ENCRYPTION_KEY).' }, { status: 500 });
    }

    const { lang } = await request.json().catch(() => ({})) as { lang?: string };
    const expiresAt = Date.now() + LINK_VALIDITY_DAYS * 24 * 60 * 60 * 1000;
    const token = await createBookingToken(secret, expiresAt);

    const baseUrl = runtime.env.APP_URL || 'https://www.vila-hedvika.net';
    const url = `${baseUrl}/${lang === 'en' ? 'en' : 'cs'}/?rt=${encodeURIComponent(token)}#booking`;

    if (runtime.env.DB) {
      await logAudit(runtime.env.DB, 'system', `Booking link issued by ${user.email}`, { expiresAt: new Date(expiresAt).toISOString() });
    }

    return Response.json({ url, expiresAt });
  } catch (error) {
    console.error('Booking link API error:', error);
    return new Response(null, { status: 500 });
  }
}
