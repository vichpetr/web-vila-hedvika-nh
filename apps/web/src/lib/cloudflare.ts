import { getCloudflareContext } from "@opennextjs/cloudflare";

let warnedAboutDB = false;

export function getRuntime() {
  let env = process.env as any;
  
  try {
    const context = getCloudflareContext();
    if (context && context.env) {
      // Merge Cloudflare environment with process.env
      env = { ...env, ...context.env };
      return { ...context, env };
    }
  } catch (e) {
    // Not in a Cloudflare context
  }

  return { env };
}

export function getDB() {
  const runtime = getRuntime();
  const db = runtime.env.DB;
  
  if (!db && process.env.NODE_ENV === 'development' && !warnedAboutDB) {
    console.warn("⚠️ D1 Database binding 'DB' not found. Local data will be mocked or empty. Run via 'npm run dev:worker' for full D1 support.");
    warnedAboutDB = true;
  }
  
  return db;
}

/** Finishes the work after the response is sent; without a Worker context it just awaits it. */
export async function runInBackground(work: () => Promise<void>): Promise<void> {
  const { ctx } = getRuntime() as { ctx?: ExecutionContext };
  if (ctx?.waitUntil) ctx.waitUntil(work());
  else await work();
}
