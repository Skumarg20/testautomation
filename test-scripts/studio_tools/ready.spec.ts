/**
 * Readiness check of an environment (1-Jan-2027, phase 2 of "Stable tests across many environments"): before tests run
 * on a login + server, is the server there and answering? Signs in (the fixture), opens the company list and reads the
 * MargBooks build. Writes ready.json to $STUDIO_DIRECT_OUT:
 *   READY     signed in and the company list came in time
 *   DEGRADED  it works but slowly (sign-in over 90 s, company list over 30 s, or the 'Slow internet connection' banner):
 *             the tests run, and their failures are read with that in mind
 *   BLOCKED   no sign-in, or no company list after a reload: no test is started (each would fail for the same reason)
 * Changes nothing in MargBooks. Used by tools/pool-run.mjs --ready.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { test } from '../lib/fixtures';
import { settings } from '../lib/config';
import { appBuild, slowBannerShown } from '../lib/overlays';

const T0 = Date.now();                       // module load: the browser start and the sign-in come after this

test('Studio tool: readiness of the environment', async ({ app }) => {
  const out = process.env.STUDIO_DIRECT_OUT || path.join('test-results', 'studio');
  fs.mkdirSync(out, { recursive: true });
  const page = app.page;
  const signinS = Math.round((Date.now() - T0) / 1000);
  const r: Record<string, unknown> = { status: 'BLOCKED', host: new URL(settings.BASE_URL).host, signin_s: signinS, reasons: [] as string[] };
  const reasons = r.reasons as string[];
  const save = () => fs.writeFileSync(path.join(out, 'ready.json'), JSON.stringify(r, null, 2), 'utf-8');
  save();
  r.build = (await appBuild(page)) || '';
  const rows = page.locator('[role=row] [col-id="compname"]');
  const t1 = Date.now();
  await page.goto(settings.BASE_URL + '/user-company', { waitUntil: 'domcontentloaded' });
  // the header cell has the same col-id: real rows are the ones after it
  const listed = async (ms: number) => page.waitForFunction(
    () => document.querySelectorAll('[role=row] [col-id="compname"]').length > 1, undefined, { timeout: ms },
  ).then(() => true, () => false);
  let ok = await listed(60000);
  if (!ok) {
    reasons.push('the company list stayed empty for 60 s: opened it once more');
    await page.goto(settings.BASE_URL + '/user-company', { waitUntil: 'domcontentloaded' }).catch(() => undefined);
    ok = await listed(60000);
  }
  r.company_list_s = Math.round((Date.now() - t1) / 1000);
  r.companies = Math.max(0, (await rows.count().catch(() => 1)) - 1);
  if (!r.build) r.build = (await appBuild(page)) || '';
  const slow = await slowBannerShown(page);
  if (!ok) {
    r.status = 'BLOCKED';
    reasons.push(`no company list on ${settings.BASE_URL}/user-company after a reload (MargBooks is not answering)`);
  } else {
    if (signinS > 90) reasons.push(`sign-in took ${signinS} s`);
    if ((r.company_list_s as number) > 30) reasons.push(`the company list took ${r.company_list_s} s`);
    if (slow) reasons.push("MargBooks shows 'Slow internet connection'");
    r.status = reasons.length ? 'DEGRADED' : 'READY';
  }
  save();
  console.log(`  [ready] ${r.status} on ${r.host} (build ${r.build || '?'}): sign-in ${signinS} s, company list ${r.company_list_s} s, ${r.companies} companies${reasons.length ? ' - ' + reasons.join('; ') : ''}`);
});
