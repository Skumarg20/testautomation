// TC_AUTH_034: FY boundary (31-03 / 01-04)   (P2; ai-projects CO-06, LIVE)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Locators: header "Books From ... to ..." (#dropdownMenuLink / #txtheadercompname), profile card (.dropdown-menu holding
// #switchOnly, tests/company/TC_COMP_001); Sale > Bill via lib/outstandingSteps.newSaleBill (Alt+N, 'Select Party');
// bill date input[id^="txtbillDate"] (lib/outstandingReportSteps.setBillDate). The bill is never saved: Esc, then
// lib/outstandingSteps.home answers "Transaction data will be loss ... close?" with Yes.
// Company: QA Garment (the sheet's example). The sheet's FY "01-04-2026 to 31-03-2027" is asserted as written.
// QUESTION: the exact out-of-FY message on Sale > Bill is not in the pack (sale cases J05+); the sheet's rule
// "refused or warned" is checked as: the date is not kept in the field, or a message about the date / year shows.
// Test data: none. Not destructive (nothing is saved).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Page } from '@playwright/test';
import type { App } from '../../lib/app';
import * as qa from '../../lib/qaCompany';
import * as os from '../../lib/outstandingSteps';
import { getToasts, pageNow, readModal } from '../../lib/safety';

const COMPANY = 'QA Garment';
const FY = '01-04-2026 to 31-03-2027';
const DATE = 'input[id^="txtbillDate"]';

async function booksRange(page: Page): Promise<string> {
  const txt = ((await page.locator('#dropdownMenuLink, #txtheadercompname').first().innerText({ timeout: 15000 })) || '').replace(/\s+/g, ' ');
  const m = /Books From\s*(\d{2}-\d{2}-\d{4})\s*to\s*(\d{2}-\d{2}-\d{4})/i.exec(txt);
  expect(m, `header shows "Books From ... to ..." (got "${txt}")`).toBeTruthy();
  return `${m![1]} to ${m![2]}`;
}

/** Type `date` in the bill Date field, Tab; what the app did: the field's value and the messages since. */
async function tryDate(app: App, date: string): Promise<{ value: string; said: string[] }> {
  const page = app.page;
  const since = await pageNow(page);
  const f = page.locator(DATE).first();
  // as lib/outstandingReportSteps.setBillDate types a bill date
  await app.click(DATE, { note: 'Bill Date' });
  await app.press('Control+a', { target: DATE });
  await app.fill(DATE, date, { fixedDate: true, note: `Bill Date ${date}` });
  await app.press('Tab', { target: DATE });
  await page.waitForTimeout(2500);
  const toasts = (await getToasts(page)).filter((t) => Number(t.at ?? 0) >= since).map((t) => String(t.t ?? ''));
  const modal = await readModal(page);
  const value = (await f.inputValue().catch(() => '')).trim();
  return { value, said: [...toasts, ...(modal ? [modal.text] : [])].map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean) };
}

const REFUSED = /date|year|f\.?\s*y|period|range|financial/i;

test('FY boundary (31-03 / 01-04) → header and profile card show 01-04-2026 to 31-03-2027 → Sale > Bill date 31-03-2026 and 01-04-2027 are refused or warned → nothing saved',
  { tag: ['@TC_AUTH_034', '@p2', '@auth', '@company-switch'] }, async ({ app }) => {
  app.meta({ id: 'TC_AUTH_034', createsData: false });
  const page = app.page;
  const start = await qa.current(page);
  const card = page.locator('.dropdown-menu.show').filter({ has: page.locator('#switchOnly') }).first();
  let startedAt = 0;

  try {
    await app.useCompany(COMPANY);      // precondition: a QA test company is open, Dashboard
    await app.press('Alt+h', { note: 'Dashboard' });
    await app.waitText('Books From');

    await test.step('1. Read the header "Books From ... to ..." range', async () => {
      expect(await booksRange(page), 'header shows 01-04-2026 to 31-03-2027').toBe(FY);
    });

    await test.step('2. Open the profile card (#dropdownMenuButton) and read "F.Y. :"; close it', async () => {
      await app.click('#dropdownMenuButton', { note: 'Profile button' });
      await expect(card).toBeVisible({ timeout: 15000 });
      const text = ((await card.innerText()) || '').replace(/\s+/g, ' ');
      expect(text, 'profile card shows "F.Y. : 01-04-2026 to 31-03-2027"').toMatch(/F\.\s*Y\.\s*:\s*01-04-2026\s*to\s*31-03-2027/);
      await page.keyboard.press('Escape');
      if (await card.isVisible().catch(() => false)) await page.mouse.click(10, Math.round((page.viewportSize()?.height ?? 800) / 2));
      await expect(card).toBeHidden({ timeout: 10000 });
    });

    await test.step('3. Open Sale > Bill, put the cursor in the bill Date field and type 31-03-2026 (one day before FY start); press Tab; note any message', async () => {
      startedAt = await pageNow(page);
      await os.newSaleBill(app);
      await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close the party list; the bill stays open' });
      const r = await tryDate(app, '31-03-2026');
      await app.note(`31-03-2026: field "${r.value}", messages: ${r.said.join(' | ') || '(none)'}`);
      expect(r.value !== '31-03-2026' || r.said.some((m) => REFUSED.test(m)),
        `31-03-2026 (before the FY) is refused or warned (field "${r.value}", messages "${r.said.join(' | ')}")`).toBe(true);
    });

    await test.step('4. Press Esc and do not save', async () => {
      await os.home(app);   // Esc; "Transaction data will be loss ... close?" -> Yes; never Save
    });

    await test.step('5. Repeat with 01-04-2027 (one day after FY end)', async () => {
      await os.newSaleBill(app);
      await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close the party list; the bill stays open' });
      const r = await tryDate(app, '01-04-2027');
      await app.note(`01-04-2027: field "${r.value}", messages: ${r.said.join(' | ') || '(none)'}`);
      expect(r.value !== '01-04-2027' || r.said.some((m) => REFUSED.test(m)),
        `01-04-2027 (after the FY) is refused or warned (field "${r.value}", messages "${r.said.join(' | ')}")`).toBe(true);
      await os.home(app);   // Esc, do not save
      const saved = (await getToasts(page)).filter((t) => Number(t.at ?? 0) >= startedAt && /saved|success/i.test(String(t.t ?? '')));
      expect(saved.map((t) => t.t), 'nothing is saved').toEqual([]);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app).catch(() => undefined);
      if (start && (await qa.current(page)) !== start) await qa.switchCompany(page, start);
    });
  }
});
