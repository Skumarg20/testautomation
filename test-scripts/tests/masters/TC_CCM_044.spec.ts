// TC_CCM_044: Changes made in the allocation popup and then cancelled are discarded   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_044 (5. Payment Voucher - Cost Centre Allocation).
// Sheet: scenario "Cancel allocation changes"; steps "Modify allocation details and cancel the modal."; expected "Unsaved changes are discarded and previously saved values remain unchanged."; manual status: Pass.
// Previously saved values = a saved voucher (R&D 1,044) reopened with Modify (F3); the popup is changed and cancelled with its x (Esc: see runs b4/b5 note).
// Run b4 (new voucher, allocation submitted, then changed + Esc): the line lost its account and amount and the Allocation
// button said 'Enter The Debit Amount First, Then Allocate It To Cost Centres.' (screenshot runs/b4/anuj/TC_CCM_044-1).
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: groups QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and QA_CC_Zone (East, North, South, West); ledgers QA_CC_Salary_Expense (Applicable = Yes, Preallocate = No) and QA_CC_Salary_Prealloc (Preallocate = Yes, Department 30/7.5/15/30/17.5 %); one payment of 1,044 (R&D 1,044).
// Destructive: saves one payment of 1,044 (kept); the modified voucher is left without saving.
// Written 28-Dec-2026. Live status: Pass (29-Dec-2026, run b6)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Cancel allocation changes → payment 1,044: R&D 1,044 saved → reopen → F3 → Edit Allocation → change to R&D 544, Store 500 → cancel (x) → the line keeps QA_CC_Salary_Expense 1,044 and reopening the popup shows R&D 1,044 → the saved voucher still has R&D 1,044 (API)",
  { tag: ['@TC_CCM_044', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_044', createsData: true });
  test.setTimeout(15 * 60_000);
  let ids: Record<string, number> = {};
  let vno = 0;
  try {
    await test.step('Precondition: a saved voucher with R&D 1,044', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      ids = await cc.ensureAll(app);
      vno = (await cc.payment(app, cc.LEDGER_MANUAL, 1044, [{ group: cc.DEPT, rows: [{ centre: 'R&D', amount: 1044 }] }])).voucherLinkid;
    });
    await test.step('1. Reopen it, change the allocation and cancel the popup (Esc)', async () => {
      await cc.openPaymentFromList(app, cc.LEDGER_MANUAL, 1044);
      await cc.modifyVoucher(app);
      await app.sleep(2);
      await cc.openAllocation(app, 0);
      await cc.allocTab(app, cc.DEPT);
      await cc.allocSetRow(app, 0, { amount: 544 });
      await cc.allocSetRow(app, 1, { centre: 'Store', amount: 500 });
      // cancel = the window's x: runs b4/b5 showed Esc here also clears the line (new voucher) or closes the whole voucher (Modify)
      await cc.allocClose(app);
      halt(app);
      expect(await cc.allocOpen(app), 'the popup is closed').toBe(false);
    });
    await test.step('2. Expected: the changes are discarded, the saved values stay', async () => {
      const amt = cc.money(await app.page.locator(`xpath=(//div[@role="row"][@row-index="0"]//div[@col-id="drAmount"])[1]`).innerText().catch(() => ''));
      const led = await app.page.locator(`xpath=(//div[@role="row"][@row-index="0"]//div[@col-id="ledgerLinkID"])[1]`).innerText().catch(() => '');
      await app.screenshot('TC_CCM_044_after_esc');
      await app.note(`line after Esc: '${led.trim()}' ${amt}`);
      expect(led.trim(), 'the line keeps its ledger').toBe(cc.LEDGER_MANUAL);
      expect(amt, 'and its amount').toBe(1044);
      await cc.openAllocation(app, 0);
      await cc.allocTab(app, cc.DEPT);
      const rows = await cc.allocRows(app);
      halt(app);
      await app.note(`after Esc: ${JSON.stringify(rows.map((r) => [r.centre, r.amount]))}`);
      expect(rows.map((r) => [r.centre, r.amount]), 'R&D 1,044 only').toEqual([['R&D', 1044]]);
      await cc.allocClose(app);
      const items = await cc.apiVoucherAllocation(app, vno);
      expect(items.map((i) => [i.costCentreLinkid, i.amount]), 'the saved voucher keeps R&D 1,044').toEqual([[ids['R&D'], 1044]]);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
