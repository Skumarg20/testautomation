// TC_CCM_066: The Cost Centre Trial Balance opens and shows a group   (P1)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_066 (8. Analytical Trial Balance).
// Sheet: scenario "Open analytical Trial Balance"; steps "Navigate to the Trial Balance and select the Cost Centre analytical view."; expected "The analytical Trial Balance opens successfully."; manual status: Pass.
// Rules (TD-28, CostCentreTrialBalanceRules.cs): built from saved allocations only; Debit = amount attributed to the expense
// ledger, Credit = the same share of the voucher credit line (Cash); opening = earlier days of the same financial year;
// a closing balance is shown on the Dr side when positive, Cr when negative. Totals from CostCentre/TrialBalance.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-steps: groups QA_CC_Department (R&D, Accounts, Support, Product Divisions, Store) and QA_CC_Zone (East, North, South, West); ledgers QA_CC_Salary_Expense (Applicable = Yes, Preallocate = No) and QA_CC_Salary_Prealloc (Preallocate = Yes, Department 30/7.5/15/30/17.5 %).
// Destructive: none.
// Written 28-Dec-2026. Live status: Pass (29-Dec-2026, run b6)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Open the analytical Trial Balance → menu: Management Report / Cost Centre Trial Balance → title 'Cost Centre Trial Balance', From / To, Cost Centre Group *, Cost Centre, Search Ledger → Cost Centre Group = QA_CC_Department → View → Opening / Period / Closing columns, no error",
  { tag: ['@TC_CCM_066', '@p1', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_066', createsData: false });
  test.setTimeout(15 * 60_000);
  const row = (t: cc.Tb, l: string) => t.Rows.find((r) => r.LedgerName === l);
  const r2 = (n: number) => Math.round(n * 100) / 100;
  try {
    await test.step('1. Open the Cost Centre Trial Balance from the menu', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      await cc.ensureAll(app);
      await cc.openReport(app, 'trialbalance');
      for (const s of ['input#txtCcFromDate', 'input#txtCcToDate', 'select#drpCcGroup', 'select#drpCcCentre', 'input#txtCcLedgerSearch', '#btnCcView']) {
        await app.assertVisible(s, { note: `${s} shown` });
      }
    });
    await test.step('2. Select the group and View: the analytical Trial Balance opens', async () => {
      await cc.reportPick(app, 'group', cc.DEPT);
      const out = await cc.reportView(app);
      halt(app);
      await app.screenshot('TC_CCM_066');
      await app.note(`screen: ${out.text.slice(0, 600)}`);
      expect(out.text, 'no error').not.toMatch(/error|exception/i);
      for (const w of ['Opening', 'Period', 'Closing']) expect(out.text, `${w} column`).toMatch(new RegExp(w, 'i'));
      expect(out.text, 'the expense ledger row').toContain(cc.LEDGER_MANUAL);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
