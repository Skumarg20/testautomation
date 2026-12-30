// TC_CCM_047: Zero amounts: a zero line asks for the amount; a zero row beside a full row follows the total rule   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_047 (5. Payment Voucher - Cost Centre Allocation).
// Sheet: scenario "Verify allocation with zero amount"; steps "Enter a zero allocation or leave an allocation amount at zero."; expected "Zero-value handling follows the defined validation rules."; manual status: (none).
// Defined rules (code): a line must have an amount before it is allocated (TD-32: "with amount 0 it asks for the amount first");
// rows may not be negative and each switched-on group must add up to the line amount (CostCentreAllocationRules.IsValidLine), so a
// zero row beside a row of the full amount is valid; a group left all at zero is refused.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: groups QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and QA_CC_Zone (East, North, South, West); ledgers QA_CC_Salary_Expense (Applicable = Yes, Preallocate = No) and QA_CC_Salary_Prealloc (Preallocate = Yes, Department 30/7.5/15/30/17.5 %); one payment of 1,047 (R&D 1,047, Store 0).
// Destructive: saves one payment of 1,047 (kept).
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b4)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Zero amounts → payment QA_CC_Salary_Expense with amount 0 → the Allocate button asks for the amount first → amount 1,047 → Department R&D 0 → Submit refused → R&D 1,047, Store 0 → accepted → F10 → saved, total 1,047",
  { tag: ['@TC_CCM_047', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_047', createsData: true });
  test.setTimeout(15 * 60_000);
  let ids: Record<string, number> = {};
  try {
    await test.step('1. A line with amount 0: allocation asks for the amount first', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      ids = await cc.ensureAll(app);
      await cc.newPayment(app);
      await cc.paymentLine(app, cc.LEDGER_MANUAL, 0, 0, false);
      const read = cc.watchNotes(app);
      await cc.openAllocation(app, 0);
      const notes = await cc.waitNotes(app, read, 4000);
      const open = await cc.allocOpen(app);
      halt(app);
      await app.screenshot('TC_CCM_047_zero_line');
      await app.note(`zero line: popup ${open}; ${cc.notesText(notes)}`);
      expect(open, 'no allocation of a zero line').toBe(false);
      expect(cc.notesText(notes), 'asks for the amount first').toMatch(/amount/i);
    });
    await test.step('2. A group left at zero is refused', async () => {
      await app.press('Control+A', { target: cc.AMOUNT_CELL(0) });
      for (const ch of '1047') await app.press(ch, { target: cc.AMOUNT_CELL(0), note: 'Amount 1047' });
      await app.press('Enter', { target: cc.AMOUNT_CELL(0), note: 'Enter' });
      await app.sleep(2.5);
      halt(app);
      expect(await cc.allocOpen(app), 'the popup opens').toBe(true);
      await cc.allocFill(app, cc.DEPT, [{ centre: 'R&D', amount: 0 }]);
      const sub = await cc.allocSubmit(app);
      halt(app);
      await app.note(`all zero: ${sub.text.slice(0, 200)}`);
      expect(sub.closed, 'refused').toBe(false);
    });
    await test.step('3. A zero row beside the full amount follows the total rule (accepted, saved)', async () => {
      await cc.allocSetRow(app, 0, { amount: 1047 });
      await cc.allocSetRow(app, 1, { centre: 'Store', amount: 0 });
      const sub = await cc.allocSubmit(app);
      halt(app);
      expect(sub.closed, `accepted (${sub.text})`).toBe(true);
      const s = await cc.savePayment(app);
      halt(app);
      expect(s.ok, `saved (${s.said})`).toBe(true);
      const items = await cc.apiVoucherAllocation(app, s.voucherLinkid);
      await app.screenshot('TC_CCM_047');
      await app.note(`saved: ${JSON.stringify(items.map((i) => [i.costCentreLinkid, i.amount]))}`);
      expect(items.reduce((a, i) => a + i.amount, 0), 'the saved rows add up to 1,047').toBe(1047);
      expect(items.find((i) => i.costCentreLinkid === ids['R&D'])?.amount, 'R&D 1,047').toBe(1047);
      expect(items.every((i) => i.amount >= 0), 'no negative row').toBe(true);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
