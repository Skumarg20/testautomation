// TC_CCM_005: Allocations saved before Cost Centre Management is switched off stay for audit and reports   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_005 (1. Control Room - Enable/Disable Cost Centre).
// Sheet: scenario "Preserve historical allocations"; steps "Save a voucher with allocations, disable the feature, and review the historical voucher and reports."; expected "Existing allocation records remain preserved for audit and reporting."; manual status: Pass.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes, then No; the fixture puts the old value back.
// Test data: ensure-steps: key-data groups/centres, ledger QA_CC_Salary_Expense; one payment of 1,000 (R&D 600, Store 400).
// Destructive: saves one payment of 1,000 with an allocation (kept: it is the history the case looks at); one setting changed and put back.
// Written 28-Dec-2026. Live status: Pass (29-Dec-2026, run b8)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Preserve historical allocations → payment QA_CC_Salary_Expense 1,000: R&D 600, Store 400, saved → Cost Centre Management = No → the voucher still has its two allocation rows (API) and the Cost Centre-wise report of R&D still lists it",
  { tag: ['@TC_CCM_005', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_005', createsData: true });
  test.setTimeout(20 * 60_000);
  let ids: Record<string, number> = {};
  let vno = 0;
  let mine: cc.DetailRow[] = [];
  try {
    await test.step('1. Save a voucher with allocations (QA_CC_Salary_Expense 1,000: R&D 600, Store 400)', async () => {
      await cc.enterCompany(app);
      await cc.ccOn(app);
      ids = await cc.ensureAll(app);
      const s = await cc.payment(app, cc.LEDGER_MANUAL, 1000, [{ group: cc.DEPT, rows: [{ centre: 'R&D', amount: 600 }, { centre: 'Store', amount: 400 }] }]);
      vno = s.voucherLinkid;
      const rows = await cc.apiVoucherAllocation(app, vno);
      await app.note(`voucher ${vno}: ${JSON.stringify(rows)}`);
      expect(rows.length, 'the voucher has its two allocation rows').toBe(2);
    });
    await test.step('2. Disable the feature (Cost Centre Management = No)', async () => {
      await app.setSetting('Cost Centre Management = No');
      await app.reload({ note: 'Reload the page' });
      await app.sleep(3);
    });
    await test.step('3. Expected: the historical voucher keeps its allocation records', async () => {
      const rows = await cc.apiVoucherAllocation(app, vno);
      await app.note(`after switching off: ${JSON.stringify(rows)}`);
      expect(rows.map((r) => [r.costCentreLinkid, r.amount]).sort(), 'R&D 600 and Store 400 are still saved on the voucher')
        .toEqual([[ids['R&D'], 600], [ids['Store'], 400]].sort());
    });
    await test.step('4. Expected: the reports still show them (Cost Centre-wise report of R&D)', async () => {
      const d = await cc.apiDetail(app, { centre: ids['R&D'] });
      mine = (d.Data?.Rows ?? []).filter((r) => r.VoucherLinkid === vno);
      await app.note(`R&D detail rows of the voucher: ${JSON.stringify(mine)}`);
      expect(mine.length, 'the Cost Centre-wise report of R&D still lists the voucher').toBe(1);
      expect(mine[0]?.Amount, 'with its 600').toBe(600);
    });
    await test.step('3. The historical voucher still shows its allocation', async () => {
      await cc.openPaymentFromList(app, cc.LEDGER_MANUAL, '1,000.00');
      await app.screenshot('TC_CCM_005_voucher');
      const items = await cc.apiVoucherAllocation(app, vno);
      expect(items.length, 'the voucher keeps its two allocation rows').toBe(2);
      // the report screen with the feature off is CCM_065's own case; here it is only noted (run b3: the menu entry stayed on
      // the dashboard while the feature was off)
      const open = await cc.tryReport(app, 'centre');
      await app.note(`Cost Centre-wise Report screen with the feature off: ${open ? 'opens' : 'does not open'}`);
      if (open) {
        await cc.reportPick(app, 'centre', 'R&D');
        const out = await cc.reportView(app);
        halt(app);
        await app.screenshot('TC_CCM_005_report');
        expect(out.text, `the report screen lists voucher ${mine[0]?.VoucherNo}`).toContain(String(mine[0]?.VoucherNo ?? 'none'));
      }
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
