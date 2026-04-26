import { getRequestContext } from "@cloudflare/next-on-pages";

export function getRuntime() {
  if (process.env.NODE_ENV === "development") {
    // In dev, we might not have the request context easily
    // This depends on how next-on-pages is running
    try {
      return getRequestContext();
    } catch (e) {
      return {
        env: process.env as any
      };
    }
  }
  return getRequestContext();
}

export function getDB() {
  const runtime = getRuntime();
  return runtime.env.DB;
}
