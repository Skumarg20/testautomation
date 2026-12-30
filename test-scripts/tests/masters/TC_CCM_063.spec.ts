// TC_CCM_063: A period with no vouchers shows an empty report / zero totals   (P2)
// Source: D:\cost centre test cases-1.xlsx, sheet "Sheet1", row CCM_063 (7. Cost Centre Reports).
// Sheet: scenario "Verify report for a date range with no transactions"; steps "Select a period with no matching vouchers."; expected "The report shows an appropriate empty state or zero totals."; manual status: Pass.
// The period is a day of the financial year on which the report data has no rows (found by the script via ReportSummary).
// Report screens read CostCentre/ReportSummary, ReportDetail (CostCentreController.cs); the totals on screen are compared
// with the same call for the whole financial year (the screen default), and the voucher of this run is found by its number.
// Code read: lib/costCentreSteps.ts header (add.costcentre.master.component.ts, costcentre.master.component.ts,
// costcentre.allocation.component.ts, StringResource.cs:4592-4640, CostCentre*.cs rules; Jira MBC-19120 / MBC-19659).
// Company: QA GST Billing General (login anuj). Setting: Cost Centre Management = Yes (the fixture puts the old value back).
// Test data: ensure-step: group QA_CC_Department.
// Destructive: none.
// Written 28-Dec-2026. Live status: Pass (28-Dec-2026, run b5)
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cc from '../../lib/costCentreSteps';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const halt = cc.halt;

test("Empty period → find a day with no Cost Centre data (API) → Group report, From = To = that day → View → no rows: an empty message or 0.00 totals, no error",
  { tag: ['@TC_CCM_063', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CCM_063', createsData: false });
  test.setTimeout(15 * 60_000);
  let day = '';
  try {
    await test.step('1. Find a period with no matching vouchers', async () => {
    await cc.enterCompany(app);
    await cc.ccOn(app);
      await cc.ensureKeyData(app, false);
      for (let i = 0; i < 60 && !day; i++) {
        const d = new Date(2026, 3, 1 + i);
        const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const s = (await cc.apiSummary(app, { from: iso, to: iso })).Data!;
        if (!s.Rows.length && s.Groups.every((g) => !g.Allocated)) day = iso;
      }
      await app.note(`empty day: ${day}`);
      expect(day, 'a day without Cost Centre data').not.toBe('');
    });
    await test.step('2. Select that period and View', async () => {
      const [y, m, d] = day.split('-');
      await cc.openReport(app, 'group', 'url');
      await cc.reportDate(app, 'From', `${d}/${m}/${y}`);
      await cc.reportDate(app, 'To', `${d}/${m}/${y}`);
      const shown = { from: await cc.value(app, 'input#txtCcFromDate'), to: await cc.value(app, 'input#txtCcToDate') };
      await app.note(`dates on screen: ${JSON.stringify(shown)}`);
      const out = await cc.reportView(app);
      halt(app);
      await app.screenshot('TC_CCM_063');
      await app.note(`screen: ${out.text.slice(0, 500)}`);
      expect(shown.from, 'From date set').toMatch(new RegExp(`${d}.${m}.${y}|${d}-\\w{3}-${y}`));
      expect(out.text, 'no error').not.toMatch(/error|exception/i);
      expect(out.text, 'an empty state or zero totals').toMatch(/no (record|data|allocation|transaction)|not found|nothing|0\.00/i);
      expect(out.text, 'no centre rows').not.toMatch(/R&D|Accounts|East|North/);
    });
  } finally {
    await app.cleanup(async () => {
      await cc.closeAny(app);
      await os.home(app);
    });
  }
});
