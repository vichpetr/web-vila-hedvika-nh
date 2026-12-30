import { getRuntime } from "@/lib/cloudflare";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ filename: string }> }) {
  try {
    const runtime = getRuntime();
    const bucket = runtime.env.BUCKET;
    
    if (!bucket) {
      console.error("R2 Bucket 'BUCKET' not found in environment");
      return new Response("Storage not configured", { status: 500 });
    }

    const { filename } = await params;
    const object = await bucket.get(filename);

    if (!object) {
      return new Response("QR Code not found", { status: 404 });
    }

    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set("etag", object.httpEtag);
    
    // Set caching headers for better performance
    headers.set("Cache-Control", "public, max-age=31536000, immutable");
    headers.set("Content-Type", "image/png");

    return new Response(object.body, {
      headers,
    });
  } catch (error) {
    console.error("QR Code serving error:", error);
    return new Response("Error serving QR code", { status: 500 });
  }
}
