import { getRequestContext } from "@cloudflare/next-on-pages";

let warnedAboutDB = false;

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
  
  if (!db && process.env.NODE_ENV === 'development' && !warnedAboutDB) {
    console.warn("⚠️ D1 Database binding 'DB' not found. Local data will be mocked or empty. Run via 'npm run dev:pages' for full D1 support.");
    warnedAboutDB = true;
  }
  
  return db;
}
