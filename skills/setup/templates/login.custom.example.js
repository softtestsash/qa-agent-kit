// qa-agent-kit custom login adapter. Copied by /qa-agent-kit:setup to .qa-kit/adapters/login.js
// and referenced from profile.json → auth.login.custom.
//
// Use it when neither the "form" nor the "api" method fits: SSO, MFA bypass headers, a token
// endpoint, a multi-step login. The kit calls it with a fresh Playwright BrowserContext, then
// saves context.storageState() for the agent's playwright-cli session.
//
// Rules: never log, return or write `password`. Never put it in a URL. Throw an Error with a
// short, credential-free message when login fails.

/**
 * @param {object} args
 * @param {string} args.baseUrl   the environment's baseUrl from profile.json
 * @param {string} args.username  from the credentials source, or a run-owned user's manifest entry
 *                                 (its password then comes from auth.runUserPassword)
 * @param {string} args.password
 * @param {string} args.role      e.g. "admin"
 * @param {import('playwright').BrowserContext} args.context
 * @param {import('playwright').Page} args.page  a page in that context, if you need one
 */
module.exports = async function login({ baseUrl, username, password, role, context, page }) {
  // Example: API login that sets a session cookie.
  const res = await context.request.post(new URL('/api/login', baseUrl).toString(), {
    data: { username, password },
  });
  if (!res.ok()) throw new Error(`login failed for role ${role}: HTTP ${res.status()}`);

  // The kit then opens baseUrl itself and fails if the app lands on a login page.
};
