import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { LLMS_MD } from "@/lib/llms";

// Truthful discovery relations only. OAuth/OIDC rels are intentionally absent — vila is
// not an authorization server; the MCP server it does run is public and unauthenticated.
const LINK_HEADER =
  '</llms.txt>; rel="service-doc", </.well-known/api-catalog>; rel="api-catalog", </.well-known/agent-card.json>; rel="agent-card", </.well-known/mcp/server-card.json>; rel="mcp-server"';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const accept = request.headers.get("accept") || "";

  // Markdown for Agents: any page requested with Accept: text/markdown returns the
  // site summary as markdown; HTML stays the default for browsers.
  if (accept.includes("text/markdown")) {
    const response = new NextResponse(LLMS_MD);
    response.headers.set("Content-Type", "text/markdown; charset=utf-8");
    response.headers.set("Vary", "Accept");
    // Rough estimate (~4 chars/token) so it doesn't go stale with every edit.
    response.headers.set("X-Markdown-Tokens", String(Math.ceil(LLMS_MD.length / 4)));
    response.headers.set("Link", LINK_HEADER);
    return response;
  }

  // Discovery Link header on the homepage for regular HTML requests.
  if (pathname === "/" || /^\/(cs|en)\/?$/.test(pathname)) {
    const response = NextResponse.next();
    response.headers.set("Link", LINK_HEADER);
    response.headers.set("Vary", "Accept");
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|.well-known|llms.txt|favicon.ico).*)"],
};
