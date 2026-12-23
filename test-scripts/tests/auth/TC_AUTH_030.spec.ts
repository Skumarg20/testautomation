// TC_AUTH_030: Profile menu shows company details   (P2; ai-projects CO-02, LIVE)
// Source: test-cases/library/auth.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Locators: profile button #dropdownMenuButton, card = the open .dropdown-menu holding #switchOnly, company name h5,
// Switch #switchOnly, Edit #txtUsrProfile, Logout #LogoutOnly (lib/data/locators.json nav.logout; tests/company/TC_COMP_001);
// header company "QA Garment (CODE) Books From dd-mm-yyyy to dd-mm-yyyy" (#dropdownMenuLink / #txtheadercompname).
// Company: QA Garment (the sheet's example); the company open before the test is opened again at the end.
// The sheet's F.Y. value "01-04-2026 to 31-03-2027" is asserted as written (precondition: books year 2026-27).
// Test data: none. Not destructive. Nothing on the card is clicked (no Edit / Switch / Logout).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Page } from '@playwright/test';
import * as qa from '../../lib/qaCompany';

const COMPANY = 'QA Garment';
const FY = '01-04-2026 to 31-03-2027';

/** The header text, e.g. "QA Garment (QAGA) Books From 01-04-2026 to 31-03-2027", parsed. */
async function header(page: Page): Promise<{ name: string; code: string; from: string; to: string }> {
  const txt = ((await page.locator('#dropdownMenuLink, #txtheadercompname').first().innerText({ timeout: 15000 })) || '').replace(/\s+/g, ' ').trim();
  const m = /^(.+?)\s*\(([^()]*)\)\s*Books From\s*(\d{2}-\d{2}-\d{4})\s*to\s*(\d{2}-\d{2}-\d{4})/i.exec(txt);
  expect(m, `header reads "<company> (<code>) Books From ... to ..." (got "${txt}")`).toBeTruthy();
  return { name: m![1].trim(), code: m![2].trim(), from: m![3], to: m![4] };
}

test('Profile menu shows company details → profile button → card: User Name, licence, e-mail, company, F.Y. 01-04-2026 to 31-03-2027, code, address; same as header; Switch / Edit / Logout',
  { tag: ['@TC_AUTH_030', '@p2', '@auth', '@company-switch'] }, async ({ app }) => {
  app.meta({ id: 'TC_AUTH_030', createsData: false });
  const page = app.page;
  const start = await qa.current(page);
  const card = page.locator('.dropdown-menu.show').filter({ has: page.locator('#switchOnly') }).first();
  let text = '';

  try {
    await app.useCompany(COMPANY);      // precondition: a QA test company is open, Dashboard
    await app.press('Alt+h', { note: 'Dashboard' });
    await app.waitText('Books From');

    await test.step('1. Click the profile button at the top right (#dropdownMenuButton)', async () => {
      await app.click('#dropdownMenuButton', { note: 'Profile button' });
      await expect(card, 'the profile card opens').toBeVisible({ timeout: 15000 });
    });

    await test.step('2. Read the profile card lines', async () => {
      text = ((await card.innerText()) || '').replace(/\s+/g, ' ');
      const h = await header(page);
      expect(text, 'card shows "User Name: <user>"').toMatch(/User Name\s*:\s*\S+/i);
      // QUESTION: the label of the licence number line is not in the pack ("licence number"); matched on the word licence/license.
      expect(text, 'card shows the licence number').toMatch(/Licen[cs]e[^:]*:?\s*\S+/i);
      expect(text, 'card shows the e-mail').toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
      const name = ((await card.locator('h5').first().innerText()) || '').replace(/\s+/g, ' ').trim();
      expect(name, 'company name (h5) is the same as in the header').toBe(h.name);
      expect(name, 'company name is the open company').toBe(COMPANY);
      expect(text, 'card shows "F.Y. : 01-04-2026 to 31-03-2027"').toMatch(/F\.\s*Y\.\s*:\s*01-04-2026\s*to\s*31-03-2027/);
      expect(`${h.from} to ${h.to}`, 'F.Y. is the same as in the header').toBe(FY);
      expect(h.code, 'the header shows a company code').not.toBe('');
      expect(text, 'card shows the company code').toContain(h.code);
      // QUESTION: the address line has no label or selector in the pack and QA company addresses are not recorded,
      // so the address itself is not compared.
      await expect(card.locator('#switchOnly'), 'button "Switch"').toBeVisible();
      await expect(card.locator('#switchOnly'), 'button "Switch"').toHaveText(/Switch/i);
      await expect(card.locator('#txtUsrProfile'), 'button "Edit"').toBeVisible();
      await expect(card.locator('#txtUsrProfile'), 'button "Edit"').toHaveText(/Edit/i);
      await expect(card.locator('#LogoutOnly, a:has-text("Logout")').first(), 'button "Logout"').toBeVisible();
    });

    await test.step('3. Press Esc or click outside to close it (do not click Edit / Switch)', async () => {
      await page.keyboard.press('Escape');
      if (await card.isVisible().catch(() => false)) await page.mouse.click(10, Math.round((page.viewportSize()?.height ?? 800) / 2));
      await expect(card, 'the profile card is closed').toBeHidden({ timeout: 10000 });
      await expect(page, 'still on the Dashboard (nothing on the card was clicked)').toHaveURL(/\/dashboard/);
    });
  } finally {
    await app.cleanup(async () => {
      if (start && (await qa.current(page)) !== start) await qa.switchCompany(page, start);
    });
  }
});
