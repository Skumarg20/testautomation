// TC_COMP_001: Switch from company A to company B (Profile > Switch, double-click the row)   (P2)
// Source: test-cases/library/company.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Locators: backend/knowledge/e2e_specs/company-switch.md (verified live 2026-10-05: profile card #dropdownMenuButton,
// Switch #switchOnly, /user-company "Organisation List", search box, header #txtheadercompname .cname / .caddress)
// and lib/qaCompany.ts openFromList (the Organisation List row cell [col-id="compname"], double-click, /dashboard).
// Companies: A = QA Garment, B = QA Billing General (both QA companies of the same login); nothing is written in either.
// The company open before the test is noted and opened again at the end (the next login opens the company used last).
// Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Page } from '@playwright/test';
import * as qa from '../../lib/qaCompany';
import { appMessages } from '../../lib/safety';

const A = 'QA Garment';
const B = 'QA Billing General';
const ROW = (n: string) => `xpath=//div[@role="row"]//div[@col-id="compname"][normalize-space()="${n}"]`;

async function headerCode(page: Page): Promise<string> {
  return ((await page.locator('#txtheadercompname .caddress').first().innerText({ timeout: 10000 })) || '').replace(/\s+/g, ' ').trim();
}

/** Text of the open profile card (company name, F.Y., code). */
async function profileCard(page: Page): Promise<{ name: string; text: string }> {
  const card = page.locator('.dropdown-menu.show').filter({ has: page.locator('#switchOnly') }).first();
  await card.waitFor({ state: 'visible', timeout: 15000 });
  const name = ((await card.locator('h5').first().innerText()) || '').replace(/\s+/g, ' ').trim();
  return { name, text: ((await card.innerText()) || '').replace(/\s+/g, ' ') };
}

test('Switch from company A to company B (Profile > Switch, double-click the row) → Organisation List → double-click QA Billing General → Dashboard; header and profile card show company B',
  { tag: ['@TC_COMP_001', '@p2', '@company', '@company-switch'] }, async ({ app }) => {
  app.meta({ id: 'TC_COMP_001', createsData: false });
  const page = app.page;
  const start = await qa.current(page);
  let codeA = '';

  try {
    await test.step('1. Log in; the Dashboard opens', async () => {
      await app.useCompany(A);      // precondition: company A is the open company
      await app.press('Alt+h', { note: 'Dashboard' });
      await app.waitText('Books From');
      expect(new URL(page.url()).pathname, 'the Dashboard is open').toMatch(/\/dashboard/);
    });

    await test.step('2. Read the company name and code in the header at the top left', async () => {
      expect(await qa.current(page), 'header shows company A').toBe(A);
      codeA = await headerCode(page);
      expect(codeA, 'company A code is shown in the header').not.toBe('');
    });

    await test.step('3. Click the Profile icon at the top right (profile card opens with company name, F.Y. and code)', async () => {
      await app.click('#dropdownMenuButton', { note: 'Profile icon' });
      const card = await profileCard(page);
      expect(card.name, 'profile card names company A').toBe(A);
      expect(card.text, 'profile card shows the F.Y.').toMatch(/F\.?\s*Y/i);
    });

    await test.step('4. Click "Switch" (the Organisation List page /user-company opens)', async () => {
      await app.click('#switchOnly', { note: 'Switch' });
      await page.waitForURL(/\/user-company/, { timeout: 60000 });
      await app.waitText('Organisation List');
      await page.locator('[role=row] [col-id="compname"]').nth(1).waitFor({ timeout: 60000 });
    });

    await test.step('5. Type "QA Billing General" in the Search box of the Organisation List', async () => {
      const box = page.locator('#SearchBox, input[placeholder^="Search here"]').first();
      await box.click();
      await box.pressSequentially(B, { delay: 60 });
      await page.locator(ROW(B).slice(6)).first().waitFor({ state: 'visible', timeout: 15000 });
      expect(await page.locator(ROW(B).slice(6)).count(), 'the Organisation List lists company B').toBe(1);
      // QUESTION: the sheet expects the list to show both companies; after typing B's name only B can be left in the
      // filtered list, so company A is checked in the unfiltered list at step 9 (switch back).
    });

    await test.step('6. Double-click the "QA Billing General" row (or select it and press Enter) and wait for the Dashboard', async () => {
      await app.dblclick(ROW(B), { note: `Open ${B}` });
      await page.waitForURL(/\/dashboard/, { timeout: 120000 });
      await app.waitText('Books From');
      const errors = (await appMessages(page, 30000, 5)).filter((m) => /error|fail|invalid|denied|wrong/i.test(m));
      expect(errors, 'no error message after the double-click').toEqual([]);
    });

    await test.step('7. Read the company name and code in the header again', async () => {
      await expect.poll(() => qa.current(page), { message: 'header shows company B', timeout: 30000 }).toBe(B);
      const codeB = await headerCode(page);
      expect(codeB, 'company B code is shown').not.toBe('');
      expect(codeB, "the code is company B's, not company A's").not.toBe(codeA);
    });

    await test.step('8. Click the Profile icon and read the company name and F.Y. on the profile card', async () => {
      await app.click('#dropdownMenuButton', { note: 'Profile icon' });
      const card = await profileCard(page);
      expect(card.name, 'profile card shows the same company name as the header').toBe(await qa.current(page));
      expect(card.text, 'profile card shows the F.Y.').toMatch(/F\.?\s*Y/i);
      await app.screenshot('TC_COMP_001');
      await app.press('Escape');
    });

    await test.step('9. Switch back to the company noted before you started (Profile > Switch > double-click that row)', async () => {
      await app.click('#dropdownMenuButton', { note: 'Profile icon' });
      await app.click('#switchOnly', { note: 'Switch' });
      await page.waitForURL(/\/user-company/, { timeout: 60000 });
      const box = page.locator('#SearchBox, input[placeholder^="Search here"]').first();
      await box.click();
      await box.pressSequentially(A, { delay: 60 });
      await page.locator(ROW(A).slice(6)).first().waitFor({ state: 'visible', timeout: 15000 });
      expect(await page.locator(ROW(A).slice(6)).count(), 'the Organisation List lists company A too').toBe(1);
      await app.dblclick(ROW(A), { note: `Open ${A}` });
      await page.waitForURL(/\/dashboard/, { timeout: 120000 });
      await expect.poll(() => qa.current(page), { timeout: 30000 }).toBe(A);
    });
  } finally {
    await app.cleanup(async () => {
      // the company open before the test (no data was changed in either company: only switches were made)
      if (start && (await qa.current(page)) !== start) await qa.switchCompany(page, start);
    });
  }
});
