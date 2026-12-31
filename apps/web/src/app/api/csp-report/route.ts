export const dynamic = "force-dynamic";

const MAX_BYTES = 8 * 1024;

/** Jen původ (nebo klíčové slovo jako "inline"): celé adresy mohou nést tokeny a osobní údaje. */
function originOf(value: unknown): string {
  if (typeof value !== "string" || !value) return "";
  try {
    const url = new URL(value);
    return url.origin === "null" ? url.protocol : url.origin;
  } catch {
    return value.slice(0, 40);
  }
}

/** Nejvýš dva segmenty cesty: /cs/email-tracking/<token> se nesmí dostat do logu celé. */
function pageOf(value: unknown): string {
  try {
    return "/" + new URL(String(value)).pathname.split("/").filter(Boolean).slice(0, 2).join("/").slice(0, 60);
  } catch {
    return "";
  }
}

async function readLimited(request: Request): Promise<string | null> {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let text = "";
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > MAX_BYTES) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
}

/** Příjem hlášení o porušení CSP z prohlížečů. Jen zapisuje do logu Workeru, nic neukládá. */
export async function POST(request: Request) {
  try {
    const body = await readLimited(request);
    const report = body ? JSON.parse(body)?.["csp-report"] : null;
    if (report && typeof report === "object") {
      const blocked = originOf(report["blocked-uri"]);
      const source = originOf(report["source-file"]);
      // Rozšíření prohlížeče vkládají vlastní skripty, na webu není co opravovat.
      if (![blocked, source].some((origin) => origin.includes("-extension"))) {
        console.warn("CSP report", JSON.stringify({
          directive: String(report["effective-directive"] || report["violated-directive"] || "").slice(0, 40),
          blocked,
          page: pageOf(report["document-uri"]),
          source,
          line: Number(report["line-number"]) || undefined,
        }));
      }
    }
  } catch {
    // Neplatné hlášení se zahodí.
  }
  return new Response(null, { status: 204 });
}
