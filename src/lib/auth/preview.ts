/**
 * Live-preview / federated OAuth client constants (server-only).
 *
 * Public open-source builds MUST NOT ship platform secrets.
 * Provide credentials via environment variables at deploy time.
 *
 *   GROK_AUTH_CLIENT_ID
 *   GROK_AUTH_CLIENT_SECRET
 *   GROK_AUTH_ISSUER (optional)
 *
 * The game itself is fully playable without auth.
 */
export const PREVIEW_CLIENT_ID =
  process.env.GROK_AUTH_CLIENT_ID?.trim() || "";

export const PREVIEW_CLIENT_SECRET =
  process.env.GROK_AUTH_CLIENT_SECRET?.trim() || "";

/** Optional OIDC issuer override (deployer may inject). */
export const GROK_ISSUER_DEFAULT =
  process.env.GROK_AUTH_ISSUER?.trim() || "https://auth.grok.me";

/**
 * Host patterns allowed for dynamic base URL in preview environments.
 * Empty by default for public clones — set your own hosts if you run a preview proxy.
 */
export const PREVIEW_ALLOWED_HOSTS: readonly string[] = [];
