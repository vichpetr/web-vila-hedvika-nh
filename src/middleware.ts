import { initializeLucia } from "./lib/auth";
import { defineMiddleware } from "astro:middleware";
// @ts-ignore
import { env } from 'cloudflare:workers';

export const onRequest = defineMiddleware(async (context, next) => {
  // Initialize locals
  context.locals.user = null;
  context.locals.session = null;

  // Use the standard import for Cloudflare env in Astro v6+
  const db = env?.DB;
  
  if (!db) {
    // Only log if we expect a DB (e.g., in production or properly configured dev)
    if (context.url.pathname.startsWith('/admin')) {
      console.warn("Middleware: DB binding not found for", context.url.pathname);
    }
    return next();
  }

  try {
    const lucia = initializeLucia(db);
    const sessionCookieName = lucia.sessionCookieName;
    
    if (!sessionCookieName) {
      return next();
    }

    const sessionId = context.cookies.get(sessionCookieName)?.value ?? null;
    
    if (!sessionId) {
      return next();
    }

    const { session, user } = await lucia.validateSession(sessionId);
    
    if (session && session.fresh) {
      const sessionCookie = lucia.createSessionCookie(session.id);
      context.cookies.set(sessionCookie.name, sessionCookie.value, sessionCookie.attributes);
    }
    
    if (!session) {
      const sessionCookie = lucia.createBlankSessionCookie();
      context.cookies.set(sessionCookie.name, sessionCookie.value, sessionCookie.attributes);
    }

    context.locals.user = user;
    context.locals.session = session;
  } catch (e) {
    console.error("Middleware Auth Error:", e);
  }

  return next();
});
