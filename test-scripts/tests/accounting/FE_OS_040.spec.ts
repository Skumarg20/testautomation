// FE_OS_040: F8 on a party in the Select Party window shows that party's outstanding   (P3, Integration; was TC_CSAL_008)
// Expected: bill-wise outstanding list of the highlighted party is shown
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding". Module: accounting (Outstanding)
// Company QA GST Billing General. Precondition 'party with an unpaid bill': a NEW Bill-By-Bill debtor gets an unpaid
// bill of 1,000 first (the sheet's QA_Party_Debtor may have other entries). F8 window selectors as accounting/TC_ACC_067.
// Data fix (as FE_OS_001-020): QA_Item_Exempt 20 x 50 = 1,000.
// TODO live: no code card for the F8 handler (sheet); window title / row text to confirm.
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";

test('F8 in Select Party shows the party outstanding → new debtor with an unpaid Sale Bill 1,000 → Sale Bill > Create → Select Party → search the party → F8 → bill-wise outstanding window lists the bill 1,000 → Esc',
  { tag: ['@FE_OS_040', '@p3', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_040', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_040');
  const bill = await os.saleBill(app, party, 1000, { create: true });     // precondition: unpaid bill

  // 1. Sale > Bill > Create -> Select Party -> highlight the party -> F8
  await os.newSaleBill(app);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', party, { insideModal: true, note: `Search ${party}` });
  await app.sleep(2.5);
  // Live 14-Dec-2026: once the F8 came before the list was filtered and nothing opened: wait for the party's row to be
  // the highlighted one, then F8 (again once if no window came)
  await app.assertVisible(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${party}"]`, { note: `${party} is in the list` });
  const win = app.page.locator('xpath=//ngb-modal-window[contains(.,"Outstanding") and contains(.,"Due Date")]');
  for (let i = 0; i < 2 && !(await win.count()); i++) {
    await app.press('F8', { target: 'input#SearchBox', note: 'F8: outstanding of the highlighted party' });
    await win.first().waitFor({ state: 'visible', timeout: 8000 }).catch(() => undefined);
  }
  await app.sleep(1.5);
  await app.assertVisible('xpath=//ngb-modal-window[contains(.,"Outstanding") and contains(.,"Due Date")]', { note: 'Outstanding window (bill-wise)' });
  await app.assertVisible(`xpath=//ngb-modal-window//div[@role="row"][contains(.,"${bill}")][contains(translate(.,",",""),"1000.00")]`, { note: `Bill ${bill} 1,000.00 listed (live: shown as 1000.00)` });
  await app.screenshot('FE_OS_040');
  expect(app.failed, 'the F8 window showed the bill').toBe(false);
  await os.leave(app);
});
