// TC_CACC_055: Edit Outstanding option is not offered when the setting is No   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (no robot steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW Bill-By-Bill debtor QA_Party_CACC_055_<time> with one credit sale bill of
// 1,000 (QA_Item_Exempt 20 x 50, 0% GST - os.saleBill, seen live), so "no outstanding balance changes" is checked on a
// bill whose balance is known.
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's "QA Billing General", trade:all). Control Room
// 'Edit Outstanding' = No is set by ensureSetting and put back by the fixture. The Utilities & Tools page is
// /mb/utillity-menu (rs.utilityEntryShown, as FE_OS_056).
// QUESTION: the sheet leaves open whether the entry is hidden or shown disabled; both pass as long as no balance changes.
// The edit attempt of step 3 is made with raw page actions (not app steps) so a refused edit does not stop the test;
// the real check is the bill's outstanding afterwards.
// Destructive: creates a party and a sale bill in the QA company (left there).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Edit Outstanding option is not offered when the setting is No',
  { tag: ['@TC_CACC_055', '@p3', '@reports', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_055', createsData: true });
  const party = os.freshName('QA_Party_CACC_055');
  let bill = '';
  let shown = false;

  await test.step("Precondition: Control Room 'Edit Outstanding' = No; a bill of 1,000 of a new party is outstanding", async () => {
    await app.useCompany(os.COMPANY);
    await app.ensureSetting('Edit Outstanding = No');
    bill = await os.saleBill(app, party, 1000, { create: true });
    const r = await os.outstanding(app, party, 'TC_CACC_055_before');
    expect(r.rows.find((x) => x.BillNo === bill)?.Outstanding, 'the bill is outstanding 1,000 before').toBe(1000);
  });

  await test.step('1. Open Utilities & Tools', async () => {
    await os.home(app);
    await app.goto('/mb/utillity-menu');
    await app.waitText('Utilities & Tools');
    await app.sleep(3);
  });

  await test.step("2. Look in the Data Management section for 'Edit Outstanding'", async () => {
    shown = await os.seen(app, 'Edit Outstanding');
    await app.screenshot('TC_CACC_055_utilities');
    await app.note(`'Edit Outstanding' shown on Utilities & Tools: ${shown}`);
  });

  await test.step('3. If it is shown, click it and try to change a bill balance', async () => {
    if (!shown) return;
    const page = app.page;
    await page.getByText('Edit Outstanding', { exact: false }).first().click({ timeout: 5000 }).catch(() => undefined);
    await page.waitForTimeout(4000);
    // try the edit the way rs.openEditOutstanding / rs.editBalance would, but every action may be refused
    await page.locator('xpath=(//ngb-modal-window//input[@id="SearchBox"] | //input[@id="SearchBox"])[last()]').fill(party).catch(() => undefined);
    await page.waitForTimeout(2500);
    await page.locator(`xpath=(//div[@col-id][normalize-space()="${party}"])[1]`).click({ timeout: 5000 }).catch(() => undefined);
    await page.keyboard.press('Enter').catch(() => undefined);
    await page.waitForTimeout(3000);
    const colId = await page.evaluate(() => {
      const h = [...document.querySelectorAll('.ag-header-cell[col-id]')].find((x) => /^balance/i.test(((x as HTMLElement).innerText || '').trim()));
      return h ? h.getAttribute('col-id') : null;
    }).catch(() => null);
    if (colId) {
      const cell = page.locator(`xpath=(//div[@role="row"][.//div[contains(normalize-space(.),"${bill}")]]//div[@col-id="${colId}"])[1]`);
      await cell.dblclick({ timeout: 5000 }).catch(() => undefined);
      await page.keyboard.press('Control+a').catch(() => undefined);
      await page.keyboard.type('500').catch(() => undefined);
      await page.keyboard.press('Enter').catch(() => undefined);
      await page.keyboard.press('F10').catch(() => undefined);
      await page.waitForTimeout(3000);
    }
    await app.screenshot('TC_CACC_055_edit_try');
    await app.note(`Edit Outstanding opened; Balance column ${colId ? 'found, 500 typed and F10 pressed' : 'not found (no edit possible)'}`);
  });

  await test.step("Expected: 'Edit Outstanding' is not offered (or does not allow any edit); no outstanding balance changes", async () => {
    // a refused or impossible edit leaves the bill as it was: that is the proof for both forms of the expected result
    const r = await os.outstanding(app, party, 'TC_CACC_055_after');
    const row = r.rows.find((x) => x.BillNo === bill);
    expect(row, 'the bill is still outstanding').toBeTruthy();
    expect(row!.Outstanding, 'no outstanding balance changes: the bill is still 1,000').toBe(1000);
    expect(row!.Adjustment, 'no adjustment was recorded on the bill').toBe(0);
  });

  await rs.home(app);
});
