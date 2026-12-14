/**
 * Test Studio tool: create a new company in MargBooks with the QA's own login, for recording in it.
 *
 * Opens Create Company (/company, CreateCompanyMasterComponent) in a window the QA sees (headed on the QA's PC, or
 * the Studio's live screen on the server), types the company name (STUDIO_NEW_COMPANY) and, when given, picks the
 * business type (STUDIO_NEW_BUSTYPE, e.g. "Chemist"). The QA fills the rest of the form (state, financial year...)
 * and saves it. The tool waits for MargBooks' answer to Company/Save (up to STUDIO_CREATE_MINUTES, default 15),
 * then checks that the company is in the Organisation List and writes STUDIO_DIRECT_OUT/created.json.
 * Form facts: compname formcontrolname, min 5 characters (createcompanymaster.component.ts createForm);
 * the save posts company/save (:1413); a missing business type answers 'Please select business type!'.
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import type { Response } from '@playwright/test';
import { test } from '../lib/fixtures';
import { settings } from '../lib/config';
import { safeWait } from '../lib/settle';

const norm = (t: string) => String(t ?? '').split(/\s+/).filter(Boolean).join(' ');

test('Studio tool: create a company', async ({ app }) => {
  const page = app.page;
  const out = process.env.STUDIO_DIRECT_OUT || path.join('test-results', 'studio');
  fs.mkdirSync(out, { recursive: true });
  const write = (d: Record<string, unknown>) => fs.writeFileSync(path.join(out, 'created.json'), JSON.stringify(d), 'utf-8');
  const name = norm(process.env.STUDIO_NEW_COMPANY || '');
  const bus = norm(process.env.STUDIO_NEW_BUSTYPE || '');
  const minutes = Number(process.env.STUDIO_CREATE_MINUTES || 15);
  test.setTimeout((minutes + 5) * 60_000);

  let saved: { ok: boolean; text: string } | null = null;
  page.on('response', async (r: Response) => {
    if (r.request().method() !== 'POST' || !/\/company\/save\b/i.test(r.url())) return;
    let text = '';
    try { text = await r.text(); } catch { /* no body */ }
    let ok = r.ok();
    try {
      const j = JSON.parse(text) as Record<string, unknown>;
      const st = j.status ?? j.Status ?? j.IsSuccess ?? j.isSuccess;
      if (st !== undefined) ok = ok && (st === 1 || st === true || st === '1');
    } catch { /* not JSON */ }
    saved = { ok, text: text.slice(0, 400) };
  });

  await page.goto(settings.BASE_URL + '/company', { waitUntil: 'domcontentloaded' });
  const nameBox = page.locator('[formcontrolname="compname"]').first();
  await nameBox.waitFor({ timeout: 60000 });
  if (name) await nameBox.fill(name);
  if (bus) {
    const sel = page.locator('select[formcontrolname="bustype"]').first();
    if (await sel.isVisible().catch(() => false)) {
      const labels = (await sel.locator('option').allInnerTexts()).map(norm);
      const hit = labels.find((l) => l.toLowerCase().startsWith(bus.toLowerCase())) || labels.find((l) => l.toLowerCase().includes(bus.toLowerCase()));
      if (hit) await sel.selectOption({ label: hit }).catch(() => undefined);
    }
  }
  console.log('  [create] Create Company is open: fill the rest of the form in the window and save it');

  const end = Date.now() + minutes * 60_000;
  let typed = name;
  while (Date.now() < end) {
    await safeWait(page, 1000);
    const v = norm(await nameBox.inputValue().catch(() => typed));
    if (v) typed = v;
    const s = saved as { ok: boolean; text: string } | null;
    if (s && s.ok) break;
    if (s && !s.ok) { console.log(`  [create] MargBooks did not save it: ${s.text.slice(0, 200)}`); saved = null; }
    if (page.isClosed()) break;
  }
  const done = saved as { ok: boolean; text: string } | null;
  if (!done || !done.ok) {
    write({ ok: false, name: typed, why: `The company was not saved within ${minutes} minutes.` });
    return;
  }
  // it is in the Organisation List now?
  await safeWait(page, 2000);
  await page.goto(settings.BASE_URL + '/user-company', { waitUntil: 'domcontentloaded' });
  const cells = page.locator('[role=row] [col-id="compname"]');
  await cells.first().waitFor({ timeout: 90000 });
  let listed = false;
  const box = page.locator('input[placeholder^="Search here"]').first();
  if (await box.isVisible().catch(() => false)) await box.fill(typed);
  for (const t0 = Date.now(); Date.now() - t0 < 20000 && !listed;) {
    listed = (await cells.allInnerTexts()).some((t) => norm(t) === typed);
    if (!listed) await safeWait(page, 500);
  }
  write({ ok: true, name: typed, listed });
  console.log(`  [create] ${typed} saved${listed ? ' and listed' : ' (not seen in the list yet)'}`);
});
