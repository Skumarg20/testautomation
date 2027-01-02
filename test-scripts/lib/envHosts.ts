/**
 * Which hosts belong to the MargBooks environment under test (1-Jan-2027, phase 2 of "Stable tests across many
 * environments"). Rules that named margbooks.com by hand missed other environments: on pre-production the app is
 * premargbooks.com and its API gateway.premargbooks.com, so the Control Room API reads (crApi.ts) and the voucher-save
 * watch (costCentreSteps.ts) never saw a call there. The environment's own domain comes from its App URL; production's
 * margbooks.com always counts too, so nothing changes on production. Mirrors backend/framework/app_hosts.py.
 */
import { settings } from './config';

const hostOf = (u: string): string => {
  try { return new URL(u).hostname.toLowerCase(); } catch { return ''; }
};

/** The site domain of a host: books6.margbooks.com -> margbooks.com, accounts.premargbooks.com -> premargbooks.com.
 *  An IP address or a one-word host (localhost) stays as it is. */
export function siteDomain(host: string): string {
  const h = String(host || '').toLowerCase().replace(/:\d+$/, '');
  if (!h || /^\d{1,3}(\.\d{1,3}){3}$/.test(h) || h.startsWith('[') || !h.includes('.')) return h;
  const p = h.split('.');
  // co.in / com.au style endings keep three labels
  const keep = p.length >= 3 && /^(co|com|net|org|gov|ac|edu)$/.test(p[p.length - 2]) && p[p.length - 1].length === 2 ? 3 : 2;
  return p.slice(-keep).join('.');
}

/** The domains of the environment under test: its App URL's and its login URL's, plus production's margbooks.com. */
export function appDomains(): string[] {
  const out = new Set<string>(['margbooks.com']);
  for (const u of [settings.BASE_URL, settings.LOGIN_URL]) {
    const d = siteDomain(hostOf(u));
    if (d) out.add(d);
  }
  return [...out];
}

/** The host is on one of the environment's domains (the host itself or any sub-host of it). */
export function isAppHost(host: string): boolean {
  const h = String(host || '').toLowerCase().replace(/:\d+$/, '');
  if (!h) return false;
  return appDomains().some((d) => h === d || h.endsWith(`.${d}`));
}

/** 'https://gatewayN.<domain>/v4.2' when `url` is a call to the environment's API gateway, else ''. */
export function gatewayBase(url: string): string {
  const m = /^(https?:\/\/(gateway[\w-]*\.[\w.-]+?)(?::\d+)?\/v[\d.]+)\//i.exec(String(url || ''));
  return m && isAppHost(m[2]) ? m[1] : '';
}

/** A call to the environment's API gateway (gateway4.margbooks.com, gateway.premargbooks.com ...), any path. */
export function isGatewayCall(url: string): boolean {
  const h = hostOf(url);
  return /^gateway[\w-]*\./.test(h) && isAppHost(h);
}

/** The URL is the login page of the environment (any of its hosts + /login, or its accounts host). */
export function isLoginPage(url: string): boolean {
  const bare = String(url || '').split('?')[0].split('#')[0];
  if (settings.LOGIN_URL && bare.startsWith(settings.LOGIN_URL)) return true;
  let u: URL;
  try { u = new URL(bare); } catch { return false; }
  if (!isAppHost(u.hostname)) return false;
  return /^\/login\/?$/i.test(u.pathname) || /^accounts\./i.test(u.hostname);
}
