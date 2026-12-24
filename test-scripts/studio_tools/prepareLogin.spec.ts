/**
 * Test Studio tool: make a MargBooks login + URL ready for the Playwright scripts ("Prepare login", 23-Dec-2026).
 *
 * Signs in with the QA's own login and URL (STUDIO_RUN_CREDS / STUDIO_RUN_URL), reads the Organisation List and
 * creates every QA company of test-scripts/lib/qa_world.json that is not there, like the one on the main QA login
 * (lib/companyCreate.ts). Running it again creates nothing new. A login that has no room for another company stops
 * with that reason (blocked), the companies made so far stay.
 * Writes STUDIO_DIRECT_OUT/prepare.json as it goes: {companies, have, created, failed: {name: why}, blocked, url}.
 * Only names starting with 'QA ' are created; nothing else in the login is opened or changed.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { test } from '../lib/fixtures';
import { settings } from '../lib/config';
import { catalogue, createQaCompany, listCompanies, planBanner, qaWorld } from '../lib/companyCreate';
import { EnvironmentNotReady } from '../lib/errors';

test('Studio tool: prepare this login for the QA scripts', async ({ app }) => {
  const page = app.page;
  const out = process.env.STUDIO_DIRECT_OUT || path.join('test-results', 'studio');
  fs.mkdirSync(out, { recursive: true });
  // $STUDIO_PREPARE_ONLY: only these names (comma separated), to try the tool on a login without filling it
  const only = String(process.env.STUDIO_PREPARE_ONLY || '').split(',').map((x) => x.trim()).filter(Boolean);
  const want = Object.keys(qaWorld().companies).filter((n) => catalogue(n) && (!only.length || only.includes(n)));
  test.setTimeout((10 + want.length * 4) * 60_000);
  // branches: made as branches of `parent` (the plan's organisation limit), limit: MargBooks' words for it, trial: its
  // banner when the plan or trial is over (the Studio shows all of it before a run: companies.readiness)
  const res: { companies: string[]; have: string[]; created: string[]; failed: Record<string, string>; blocked: string; url: string;
    branches: string[]; parent: string; limit: string; trial: string; want: string[]; stopped: string } =
    { companies: [], have: [], created: [], failed: {}, blocked: '', url: settings.BASE_URL, branches: [], parent: '', limit: '', trial: '', want, stopped: '' };
  const save = () => fs.writeFileSync(path.join(out, 'prepare.json'), JSON.stringify(res), 'utf-8');

  res.companies = await listCompanies(page);
  res.have = want.filter((n) => res.companies.includes(n));
  // the 'free trial has expired' banner is in the dashboard's side bar, not on the Organisation List
  res.trial = await planBanner(page);
  if (!res.trial) {
    await page.goto(settings.BASE_URL + '/dashboard', { waitUntil: 'domcontentloaded' }).catch(() => undefined);
    for (let i = 0; i < 16 && !res.trial; i++) {
      await page.waitForTimeout(500);
      res.trial = await planBanner(page);
    }
  }
  save();
  const missing = want.filter((n) => !res.companies.includes(n));
  console.log(`  [prepare] ${res.have.length} of ${want.length} QA companies are in this login; ${missing.length} to create`);
  // 24-Dec-2026 (production, books1): every company save went unanswered for 2 minutes and the job held the login (the
  // QA's run waited) for 40+ minutes. After 2 failures in a row the rest would fail the same way: stop and say so.
  let inARow = 0;
  for (const name of missing) {
    if (inARow >= 2) {
      res.stopped = `stopped after ${inARow} companies in a row could not be created (last: ${Object.values(res.failed).slice(-1)[0] || '?'}); ` +
        `not tried: ${missing.filter((n) => !res.created.includes(n) && !(n in res.failed)).join(', ')}`;
      save();
      console.log(`  [prepare] ${res.stopped}`);
      break;
    }
    try {
      const made = await createQaCompany(page, name, (m) => console.log(m));
      res.created.push(name);
      inARow = 0;
      if (made.asBranch) {
        res.branches.push(name);
        res.parent = made.parent;
        res.limit = made.limit || res.limit;
      }
    } catch (e) {
      const why = String((e as Error)?.message ?? e).split('\n')[0].slice(0, 300);
      if (e instanceof EnvironmentNotReady) {
        res.blocked = why;                      // no room for more: the others would get the same answer
        save();
        console.log(`  [prepare] stopped: ${why}`);
        break;
      }
      res.failed[name] = why;
      inARow += 1;
      console.log(`  [prepare] ${name} could not be created: ${why}`);
    }
    save();
  }
  res.companies = await listCompanies(page).catch(() => res.companies);
  save();
  console.log(`  [prepare] ready: ${res.have.length} were there, ${res.created.length} created` +
    (Object.keys(res.failed).length ? `, ${Object.keys(res.failed).length} failed` : '') + (res.blocked ? ` (${res.blocked})` : ''));
});
