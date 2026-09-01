// Minimal but real MCP server (JSON-RPC 2.0 over HTTP, Streamable HTTP transport).
// Exposes read-only tools backed by actual endpoints — no duplicated facts:
//   check_availability -> GET {siteUrl}/api/availability
//   get_reviews        -> the same buildReviewsData the /reviews endpoint uses
//   get_property_info  -> GET {siteUrl}/llms.txt (single source of truth for facts)
//
// Public and unauthenticated by design: everything it exposes is already public on the
// website, so there is nothing to protect and no OAuth layer to bolt on.

import { buildReviewsData, type ReviewsConfig, type ReviewsData } from "./reviews";

export const MCP_PROTOCOL_VERSION = "2024-11-05";
export const MCP_SERVER_INFO = { name: "vila-hedvika", version: "1.0.0" };

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

export interface McpConfig extends ReviewsConfig {
  /** Public site base URL, e.g. https://www.vila-hedvika.net */
  siteUrl: string;
  /**
   * Source for get_reviews. The cron worker passes its cached getter so that this
   * public, unauthenticated endpoint cannot be used to run up Google Places charges.
   * Without it we fall back to a live fetch — fine for local runs and tests.
   */
  getReviews?: () => Promise<ReviewsData>;
}

const TOOLS = [
  {
    name: "check_availability",
    description:
      "Zjistit obsazené termíny, sezónu a cenu za noc pro Vilu Hedvika (celý dům, až 6 osob, Nové Hrady u Litomyšle). Vrací JSON s poli occupied, season a pricePerNight.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "get_reviews",
    description:
      "Získat souhrnné recenze hostů z Google a Mapy.cz včetně průměrného hodnocení a počtu.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "get_property_info",
    description:
      "Získat základní fakta o ubytování: adresu, kapacitu, cenu, check-in/out, vybavení a odkazy (markdown).",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
] as const;

const ok = (id: JsonRpcRequest["id"], result: unknown) => ({ jsonrpc: "2.0", id: id ?? null, result });
const err = (id: JsonRpcRequest["id"], code: number, message: string) => ({
  jsonrpc: "2.0",
  id: id ?? null,
  error: { code, message },
});
const textResult = (text: string) => ({ content: [{ type: "text", text }] });

async function callTool(name: string, config: McpConfig): Promise<unknown> {
  switch (name) {
    case "check_availability": {
      const res = await fetch(`${config.siteUrl}/api/availability`);
      if (!res.ok) throw new Error(`availability HTTP ${res.status}`);
      return textResult(await res.text());
    }
    case "get_reviews": {
      const data = await (config.getReviews ? config.getReviews() : buildReviewsData(config));
      return textResult(JSON.stringify(data));
    }
    case "get_property_info": {
      const res = await fetch(`${config.siteUrl}/llms.txt`, {
        headers: { Accept: "text/markdown" },
      });
      if (!res.ok) throw new Error(`llms.txt HTTP ${res.status}`);
      return textResult(await res.text());
    }
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

/**
 * Handle one JSON-RPC message. Returns the response object, or null for
 * notifications (no id), which must be answered with 202 and no body.
 */
export async function handleMcpMessage(
  body: JsonRpcRequest,
  config: McpConfig,
): Promise<object | null> {
  const { id, method } = body;

  switch (method) {
    case "initialize":
      return ok(id, {
        protocolVersion: MCP_PROTOCOL_VERSION,
        capabilities: { tools: { listChanged: false } },
        serverInfo: MCP_SERVER_INFO,
      });

    case "notifications/initialized":
      return null; // notification — no response

    case "ping":
      return ok(id, {});

    case "tools/list":
      return ok(id, { tools: TOOLS });

    case "tools/call": {
      const name = String(body.params?.name ?? "");
      try {
        return ok(id, await callTool(name, config));
      } catch (e) {
        // Tool errors are reported in-band so the agent can see what failed.
        return ok(id, { ...textResult(`Error: ${(e as Error).message}`), isError: true });
      }
    }

    default:
      return err(id, -32601, `Method not found: ${method}`);
  }
}
