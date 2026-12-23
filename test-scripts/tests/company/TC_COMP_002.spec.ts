// TC_COMP_002: Session after the switch   (P2)
// Source: test-cases/library/company.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Locators and session keys: backend/knowledge/e2e_specs/company-switch.md (localStorage checkedLinkId,
// LoggedInUserInfo.SelectedCompany.compname; profile card #dropdownMenuButton, Switch #switchOnly, /user-company).
// The "F12 > Application > Local Storage" steps are done by reading window.localStorage (read only, nothing changed).
// Companies: A = QA Garment, B = QA Billing General; the company open before the test is opened again at the end.
// Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Page } from '@playwright/test';
import * as qa from '../../lib/qaCompany';

const A = 'QA Garment';
const B = 'QA Billing General';
const ROW = (n: string) => `xpath=//div[@role="row"]//div[@col-id="compname"][normalize-space()="${n}"]`;

/** localStorage checkedLinkId and LoggedInUserInfo.SelectedCompany.compname (read only). */
async function session(page: Page): Promise<{ linkId: string | null; compname: string | null }> {
  return page.evaluate(() => {
    const linkId = localStorage.getItem('checkedLinkId');
    let compname: string | null = null;
    try {
      const info = JSON.parse(localStorage.getItem('LoggedInUserInfo') || 'null');
      compname = info && info.SelectedCompany ? String(info.SelectedCompany.compname ?? '').trim() : null;
    } catch { compname = null; }
    return { linkId, compname };
  });
}

test('Session after the switch → note checkedLinkId and SelectedCompany in company A → switch to QA Billing General → compname is B, checkedLinkId changed → F5 stays on B',
  { tag: ['@TC_COMP_002', '@p2', '@company', '@company-switch'] }, async ({ app }) => {
  app.meta({ id: 'TC_COMP_002', createsData: false });
  const page = app.page;
  const start = await qa.current(page);
  let before = { linkId: null as string | null, compname: null as string | null };

  try {
    await test.step('1. Log in with company A (QA Garment) open', async () => {
      await app.useCompany(A);
      expect(await qa.current(page), 'company A is open').toBe(A);
    });

    await test.step('2-3. Press F12, open Application > Local Storage > the MargBooks site; note the value of key "checkedLinkId" and the "compname" inside key "LoggedInUserInfo" > SelectedCompany', async () => {
      before = await session(page);
      await app.note(`before the switch: checkedLinkId=${before.linkId}, compname=${before.compname}`);
      expect(before.linkId, 'checkedLinkId is stored').toBeTruthy();
      expect(before.compname, 'SelectedCompany.compname is company A').toBe(A);
    });

    await test.step('4. Click the Profile icon at the top right (profile card opens with company name, F.Y. and code)', async () => {
      await app.click('#dropdownMenuButton', { note: 'Profile icon' });
      await page.locator('#switchOnly').waitFor({ state: 'visible', timeout: 15000 });
    });

    await test.step('5. Click "Switch" (the Organisation List page /user-company opens)', async () => {
      await app.click('#switchOnly', { note: 'Switch' });
      await page.waitForURL(/\/user-company/, { timeout: 60000 });
      await app.waitText('Organisation List');
      await page.locator('[role=row] [col-id="compname"]').nth(1).waitFor({ timeout: 60000 });
    });

    await test.step('6. Type "QA Billing General" in the Search box of the Organisation List', async () => {
      const box = page.locator('#SearchBox, input[placeholder^="Search here"]').first();
      await box.click();
      await box.pressSequentially(B, { delay: 60 });
      await page.locator(ROW(B).slice(6)).first().waitFor({ state: 'visible', timeout: 15000 });
    });

    await test.step('7. Double-click the "QA Billing General" row (or select it and press Enter) and wait for the Dashboard', async () => {
      await app.dblclick(ROW(B), { note: `Open ${B}` });
      await page.waitForURL(/\/dashboard/, { timeout: 120000 });
      await expect.poll(() => qa.current(page), { timeout: 30000 }).toBe(B);
    });

    await test.step('8. In Local Storage refresh and read "checkedLinkId" and LoggedInUserInfo > SelectedCompany > compname again', async () => {
      const after = await session(page);
      await app.note(`after the switch: checkedLinkId=${after.linkId}, compname=${after.compname}`);
      expect(after.compname, 'LoggedInUserInfo.SelectedCompany.compname is company B').toBe(B);
      expect(after.linkId, 'checkedLinkId is stored').toBeTruthy();
      expect(after.linkId, "checkedLinkId has a different number than before the switch (company B's link id)").not.toBe(before.linkId);
    });

    await test.step('9. Press F5 to reload the page and read the header company name', async () => {
      await app.reload({ note: 'F5' });
      await app.waitText('Books From');
      // the sheet marks this UNVERIFIED (assumed from "next login opens the company used last"); asserted as the sheet expects
      expect(await qa.current(page), 'after F5 the app stays on company B; it does not fall back to company A').toBe(B);
      expect((await session(page)).compname, 'the stored company is still B after F5').toBe(B);
      await app.screenshot('TC_COMP_002');
    });

    await test.step('10. Switch back to the company you started in', async () => {
      if (start) await qa.switchCompany(page, start);
      if (start) expect(await qa.current(page), 'the start company is open again').toBe(start);
    });
  } finally {
    await app.cleanup(async () => {
      if (start && (await qa.current(page)) !== start) await qa.switchCompany(page, start);
    });
  }
});
