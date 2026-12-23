/**
 * Per-login names for the run-state files under test-scripts/.auth (settings put-back journal, stuck settings, invoice
 * layout put-back, design export files).
 *
 * Several MargBooks logins run tests at the same time (tools/pool-run.mjs, 22-Dec-2026). With one shared file a run on
 * login B would 'put back' login A's live changes in a company of the same name on ANOTHER account, or drop them as
 * unknown, and two read-modify-write cycles at once could lose an entry. So every login that is not the repo's default
 * login (own credentials: STUDIO_RUN_CREDS=1, or a $COMPANY_MAP) keeps its own file: pending-settings.<user>.json.
 * The default login keeps the plain names (pending-settings.json), as before.
 */
import { settings } from './config';

export function loginTag(): string {
  const own = process.env.STUDIO_RUN_CREDS === '1' || String(process.env.COMPANY_MAP ?? '').trim() !== '';
  if (!own || !settings.USER) return '';
  return settings.USER.toLowerCase().replace(/[^a-z0-9]+/g, '_');
}

/** `name` for the default login; `stem.<user>.ext` for any other login ('pending-settings.json' -> 'pending-settings.anuj_r_margbooks_net.json'). */
export function perLogin(name: string): string {
  const tag = loginTag();
  if (!tag) return name;
  const dot = name.lastIndexOf('.');
  const slash = Math.max(name.lastIndexOf('/'), name.lastIndexOf('\\'));
  return dot > slash ? `${name.slice(0, dot)}.${tag}${name.slice(dot)}` : `${name}.${tag}`;
}
