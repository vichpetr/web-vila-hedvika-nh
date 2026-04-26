import { getRequestContext } from "@cloudflare/next-on-pages";

export function getRuntime() {
  try {
    const context = getRequestContext();
    if (context && context.env) return context;
  } catch (e) {
    // Not in a Cloudflare context
  }

  // Fallback for local development
  return {
    env: process.env as any
  };
}

export function getDB() {
  const runtime = getRuntime();
  const db = runtime.env.DB;
  
  if (!db && process.env.NODE_ENV === 'development') {
    console.warn("D1 Database binding 'DB' not found. Please ensure you are running with Cloudflare bindings.");
  }
  
  return db;
}
