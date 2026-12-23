/**
 * Fast mode ($STUDIO_FAST=1, 21-Dec-2026): opt-in speed-ups measured on live runs (a 10-16 min case spent 2-4.5 min
 * waiting for optional pop-ups that never came, ~5 min in sleeps that end on page-idle, and loads third-party scripts).
 *  - optional clicks: 0.5 s check when no window is open and no spinner (app.optionalWaitMs)
 *  - sleeps are NOT shortened (tried 21-Dec-2026: absence checks right after a sleep saw half-loaded lists)
 *  - modal form fields (not search boxes): filled in one go and read back, else typed key by key (app 'fill')
 *  - analytics / chat / ad scripts are not loaded (fixtures.signedInSession) - never MargBooks' own requests
 * Asserts and waits for real results are unchanged.
 */
export const FAST = ['1', 'true', 'yes'].includes(String(process.env.STUDIO_FAST ?? '').trim().toLowerCase());

/** Third-party hosts that never matter to a test (analytics, tag managers, chat widgets, ads). */
export const BLOCK_HOSTS = /(^|\.)(google-analytics\.com|googletagmanager\.com|doubleclick\.net|googleadservices\.com|facebook\.net|facebook\.com|hotjar\.com|clarity\.ms|tawk\.to|zopim\.com|zdassets\.com|intercom\.io|crisp\.chat|freshchat\.com|mixpanel\.com|segment\.io|newrelic\.com|nr-data\.net|smartlook\.com|mouseflow\.com|linkedin\.com|licdn\.com)$/i;
