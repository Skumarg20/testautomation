/**
 * Test Studio tool: the companies this MargBooks login can open (Organisation List, /user-company).
 * Signs in with the QA's own login and URL (STUDIO_RUN_CREDS / STUDIO_RUN_URL), reads every row of the list
 * (it scrolls: the grid only draws the rows in view) and writes STUDIO_DIRECT_OUT/companies.json.
 * Reads only: nothing is opened or changed.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { test } from '../lib/fixtures';
import { settings } from '../lib/config';
import { safeWait } from '../lib/settle';

const norm = (t: string) => String(t ?? '').split(/\s+/).filter(Boolean).join(' ');

test('Studio tool: list the companies of this login', async ({ app }) => {
  const page = app.page;
  const out = process.env.STUDIO_DIRECT_OUT || path.join('test-results', 'studio');
  fs.mkdirSync(out, { recursive: true });
  await page.goto(settings.BASE_URL + '/user-company', { waitUntil: 'domcontentloaded' });
  const cells = page.locator('[role=row] [col-id="compname"]');
  await cells.first().waitFor({ timeout: 90000 });
  // the first cell is the header ("Organisation Name"): wait for real rows
  for (const t0 = Date.now(); Date.now() - t0 < 60000 && (await cells.count()) <= 1;) await safeWait(page, 300);
  const header = norm(await cells.first().innerText().catch(() => ''));
  const seen = new Set<string>();
  let still = 0;
  const viewport = page.locator('.ag-body-viewport, .ag-center-cols-viewport').first();
  for (let i = 0; i < 200 && still < 4; i++) {
    const before = seen.size;
    for (const t of await cells.allInnerTexts()) {
      const n = norm(t);
      if (n && n !== header && !/^organi[sz]ation name$/i.test(n)) seen.add(n);
    }
    still = seen.size === before ? still + 1 : 0;
    const moved = await viewport.evaluate((e) => {
      const top = e.scrollTop;
      e.scrollBy(0, Math.max(200, e.clientHeight - 40));
      return e.scrollTop !== top;
    }).catch(() => false);
    if (!moved && i > 0) still += 1;
    await safeWait(page, 250);
  }
  const companies = [...seen].sort((a, b) => a.localeCompare(b));
  fs.writeFileSync(path.join(out, 'companies.json'), JSON.stringify({ companies, url: settings.BASE_URL }), 'utf-8');
  console.log(`  [companies] ${companies.length} companies for this login`);
});
