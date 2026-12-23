// TC_AUTH_033: Financial-year switch   (P2; ai-projects CO-05, LIVE; global.ts:1061; APIs Company/GetFinancialYears, FinancialYear/List)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Locators: header "Books From ... to ..." (#dropdownMenuLink / #txtheadercompname), profile #dropdownMenuButton,
// Switch #switchOnly, Organisation List rows [col-id="compname"] (tests/company/TC_COMP_001, lib/qaCompany.ts);
// "each books year is its own organisation row" (ai-projects company_switch_page.py switch_year()).
// Company: QA Garment (the sheet's example). DATA NEED (sheet Q7): the company must have a second books year row in
// the Organisation List. A books year cannot be made by a test (that is a year close, never scripted), so when the row
// is missing this spec FAILS at step 3 and says so.
// The year rows may carry the same name, so each row of the company is opened until the header shows another range;
// the original year is opened again at step 6 and, if a step failed, in the clean-up.
// Test data: none. Not destructive (only switches the open year; nothing is written).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Page } from '@playwright/test';
import * as qa from '../../lib/qaCompany';

const COMPANY = 'QA Garment';
const BODY_NAMES = '[role=row][row-index] [col-id="compname"]';

/** "Books From dd-mm-yyyy to dd-mm-yyyy" of the header. */
async function booksRange(page: Page): Promise<string> {
  const txt = ((await page.locator('#dropdownMenuLink, #txtheadercompname').first().innerText({ timeout: 15000 })) || '').replace(/\s+/g, ' ');
  const m = /Books From\s*(\d{2}-\d{2}-\d{4})\s*to\s*(\d{2}-\d{2}-\d{4})/i.exec(txt);
  expect(m, `header shows "Books From ... to ..." (got "${txt}")`).toBeTruthy();
  return `${m![1]} to ${m![2]}`;
}

/** Profile > Switch > search the company: the row indexes of every row whose name contains it. */
async function companyRows(page: Page): Promise<string[]> {
  await page.locator('#dropdownMenuButton').click();
  await page.locator('#switchOnly').click();
  await page.waitForURL(/\/user-company/, { timeout: 60000 });
  await page.getByText('Organisation List').first().waitFor({ timeout: 60000 });
  await page.locator(BODY_NAMES).first().waitFor({ timeout: 60000 });
  const box = page.locator('#SearchBox, input[placeholder^="Search here"]').first();
  await box.click();
  await box.pressSequentially(COMPANY, { delay: 60 });
  await page.waitForTimeout(2500);
  const cells = page.locator(BODY_NAMES).filter({ hasText: COMPANY });
  const out: string[] = [];
  for (let i = 0; i < await cells.count(); i++) {
    const idx = await cells.nth(i).locator('xpath=ancestor::*[@role="row"][1]').getAttribute('row-index');
    if (idx !== null) out.push(idx);
  }
  return out;
}

/** Open rows of the company one by one until the header range matches `want` (true) or differs from `not` (false). */
async function openYear(page: Page, pick: (range: string) => boolean): Promise<string | null> {
  const rows = await companyRows(page);
  for (const idx of rows) {
    if (!new URL(page.url()).pathname.includes('user-company')) await companyRows(page);
    await page.locator(`[role=row][row-index="${idx}"] [col-id="compname"]`).first().dblclick();
    await page.waitForURL(/\/dashboard/, { timeout: 120000 });
    await page.getByText('Books From').first().waitFor({ timeout: 60000 });
    await page.waitForTimeout(1500);
    const r = await booksRange(page);
    if (pick(r)) return r;
  }
  return null;
}

test('Financial-year switch → header FY text is not a dropdown → profile > Switch → double-click the other books-year row → header shows that year → SortedFinYears lists the years → switch back',
  { tag: ['@TC_AUTH_033', '@p2', '@auth', '@company-switch'] }, async ({ app }) => {
  app.meta({ id: 'TC_AUTH_033', createsData: false });
  const page = app.page;
  const start = await qa.current(page);
  let original = '';
  let other: string | null = null;
  let rows: string[] = [];

  try {
    await app.useCompany(COMPANY);      // precondition: a QA test company is open, Dashboard
    await app.press('Alt+h', { note: 'Dashboard' });
    await app.waitText('Books From');
    original = await booksRange(page);

    await test.step('1. Click the FY text in the header and note that it is not a dropdown', async () => {
      const url = page.url();
      await page.getByText(/Books From/).first().click();
      await page.waitForTimeout(1500);
      await expect(page.locator('.dropdown-menu.show'), 'header FY text does not open any list').toHaveCount(0);
      await expect(page.locator('ngb-modal-window'), 'header FY text does not open any window').toHaveCount(0);
      expect(page.url(), 'the click does not navigate').toBe(url);
    });

    await test.step('2. Profile button (#dropdownMenuButton) > Switch (#switchOnly)', async () => {
      rows = await companyRows(page);
    });

    await test.step('3. In the Organisation List find the row of the other books year of the same company', async () => {
      expect(rows.length, `DATA NEED (Q7): ${COMPANY} has a second books-year row in the Organisation List`).toBeGreaterThanOrEqual(2);
    });

    await test.step('4. Double-click that row and wait for the Dashboard', async () => {
      other = await openYear(page, (r) => r !== original);
      expect(other, `a row of ${COMPANY} opens a books year other than ${original}`).not.toBeNull();
    });

    await test.step('5. Read the header "Books From ... to ..."', async () => {
      const now = await booksRange(page);
      expect(now, "after choosing the other year row the header shows that year's range").toBe(other);
      expect(now, 'the range is not the original year').not.toBe(original);
      expect(await qa.current(page), 'still the same company').toBe(COMPANY);
      // SortedFinYears in Local Storage lists the company's years (entries carry NewFinancialYearFromDate yyyy-mm-dd...)
      const raw = await page.evaluate(() => localStorage.getItem('SortedFinYears'));
      expect(raw, 'SortedFinYears is in Local Storage').toBeTruthy();
      const iso = (d: string) => d.split('-').reverse().join('-');    // dd-mm-yyyy -> yyyy-mm-dd
      for (const r of [original, now]) {
        expect(raw!, `SortedFinYears lists the year starting ${r.split(' to ')[0]}`).toContain(iso(r.split(' to ')[0]));
      }
    });

    await test.step('6. Switch back to the original year the same way', async () => {
      const back = await openYear(page, (r) => r === original);
      expect(back, `the original year ${original} is open again`).toBe(original);
    });
  } finally {
    await app.cleanup(async () => {
      if (original && (await qa.current(page)) === COMPANY && (await booksRange(page).catch(() => original)) !== original) {
        await openYear(page, (r) => r === original);
      }
      if (start && (await qa.current(page)) !== start) await qa.switchCompany(page, start);
    });
  }
});
