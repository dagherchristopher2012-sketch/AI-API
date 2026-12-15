// Secrets are not in wrangler.jsonc, so `wrangler types` does not list them.
interface Env {
  /** Set with: npx wrangler secret put ANTHROPIC_API_KEY. Never commit it. */
  ANTHROPIC_API_KEY?: string;
  /** Local testing only: point the client at a mock API (in .dev.vars). Leave unset in production. */
  ANTHROPIC_BASE_URL?: string;
}
