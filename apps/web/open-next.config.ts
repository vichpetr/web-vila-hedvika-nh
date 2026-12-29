import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// No incremental cache: every route is force-dynamic, so there is nothing to revalidate.
export default defineCloudflareConfig();
