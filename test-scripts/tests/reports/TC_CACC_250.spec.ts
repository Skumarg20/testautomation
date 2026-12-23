// TC_CACC_250: Sale / Purchase Register configuration Show Bill Discount and Show Other Amount add columns   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (no robot steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW debtor QA_Party_CACC_250_<time> with a credit sale bill of QA_Item_Exempt
// 20 x 50 = 1,000 and a bill discount of 10 % (Bill Discount 100, value 900), and a NEW supplier QA_Supplier_CACC_250_<time>
// with a purchase bill of 500 (om.purchaseBill).
// Data notes: company QA GST Billing General (os.COMPANY). Settings 'Sales/Purchase Report Configuration > Show Bill
// Discount' (258) and '> Show Other Amount' (259) are set by the test and put back by the fixture. Registers by route:
// /report/register/sale and /report/register/purchase (backend/knowledge/e2e_specs/dashboard.md, notifications-export.md, live).
// QUESTION: no proven step adds an 'other amount' (freight) to a sale / purchase bill; the Other Amount column is checked
// for presence only. The bill discount box is #txtbillDiscountPercentage (app.setBillDiscount).
// Destructive: creates two parties, a sale bill and a purchase bill in the QA company (left there).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as rs from '../../lib/outstandingReportSteps';

const DISC = 'Sales/Purchase Report Configuration > Show Bill Discount';
const OTHER = 'Sales/Purchase Report Configuration > Show Other Amount';
const discHead = (h: string) => /bill\s*disc/i.test(h);
const otherHead = (h: string) => /other\s*am/i.test(h);

async function register(app: App, kind: 'sale' | 'purchase', shot: string): Promise<rs.Grid> {
  await os.home(app);
  await app.goto(`/report/register/${kind}`);
  await app.waitText(kind === 'sale' ? 'Sale Register' : 'Purchase Register');
  await app.sleep(5);
  const g = await rs.readGrid(app);
  await app.screenshot(shot);
  await app.note(`${kind} register columns: ${JSON.stringify(g.heads)}; total ${JSON.stringify(rs.totalRow(g) ?? {})}`);
  return g;
}

/** Grand Total amounts by column id (numeric cells). A column hidden with No is simply absent, so only the columns
 *  shown both times are compared. */
function grand(g: rs.Grid): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(rs.totalRow(g) ?? {})) if (k.startsWith('col:') && /\d/.test(v)) out[k] = os.num(v);
  return out;
}

const rowWith = (g: rs.Grid, text: string) => g.rows.find((r) => Object.values(r).some((v) => v.includes(text)));

test('Sale / Purchase Register configuration Show Bill Discount and Show Other Amount add columns',
  { tag: ['@TC_CACC_250', '@p3', '@reports', '@register'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_250', createsData: true });
  const party = os.freshName('QA_Party_CACC_250');
  const supplier = os.freshName('QA_Supplier_CACC_250');
  const inv = os.freshName('QA250').replace('_', '');
  const yes: Record<string, Record<string, number>> = {};

  await test.step("Precondition: sale bills in the period with a bill discount and an 'other amount' (e.g. freight); one purchase bill with the same", async () => {
    await app.useCompany(os.COMPANY);
    await os.newSaleBill(app);
    await os.createParty(app, party);
    await os.itemLine(app, 1000);
    await app.setBillDiscount(10, { note: 'Bill discount 10 % (100 on 1,000)' });
    await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(translate(normalize-space(.),",",""),"900.00")]', { note: 'Invoice Value 900.00 after the discount' });
    await os.saveBill(app);
    await om.purchaseBill(app, supplier, inv, 500);
  });

  await test.step("1-2. Open Settings > Control Room > Configure and search 'Sales/Purchase Report Configuration'; set 'Show Bill Discount' (258) = Yes and 'Show Other Amount' (259) = Yes; Save.", async () => {
    await app.setSetting(`${DISC} = Yes`);
    await app.setSetting(`${OTHER} = Yes`);
  });

  await test.step('3. Open the Sale Register for the period; look at the columns and grand total.', async () => {
    const g = await register(app, 'sale', 'TC_CACC_250_sale_yes');
    const hd = g.heads.find(discHead);
    expect(hd, 'with Yes the Sale Register shows a Bill Discount column').toBeTruthy();
    expect(g.heads.some(otherHead), 'with Yes the Sale Register shows an Other Amount column').toBe(true);
    const row = rowWith(g, party);
    expect(row, 'the test sale bill is in the register').toBeTruthy();
    expect(os.num(row![hd!]), 'its Bill Discount is 100 (10 % of 1,000)').toBe(100);
    yes.sale = grand(g);
    expect(Object.keys(yes.sale).length, 'the Sale Register has a grand total').toBeGreaterThan(0);
  });

  await test.step('4. Open the Purchase Register; look at the columns.', async () => {
    const g = await register(app, 'purchase', 'TC_CACC_250_purchase_yes');
    expect(g.heads.some(discHead), 'with Yes the Purchase Register shows a Bill Discount column').toBe(true);
    expect(g.heads.some(otherHead), 'with Yes the Purchase Register shows an Other Amount column').toBe(true);
    expect(rowWith(g, supplier), 'the test purchase bill is in the register').toBeTruthy();
    yes.purchase = grand(g);
  });

  await test.step('5. Set both = No; Save; reopen both registers.', async () => {
    await app.setSetting(`${DISC} = No`);
    await app.setSetting(`${OTHER} = No`);
    for (const kind of ['sale', 'purchase'] as const) {
      const g = await register(app, kind, `TC_CACC_250_${kind}_no`);
      expect(g.heads.some(discHead), `with No the ${kind} register hides Bill Discount`).toBe(false);
      expect(g.heads.some(otherHead), `with No the ${kind} register hides Other Amount`).toBe(false);
      const no = grand(g);
      const common = Object.keys(no).filter((k) => k in yes[kind]);
      expect(common.length, `${kind} register: grand total columns to compare`).toBeGreaterThan(0);
      for (const k of common) expect(no[k], `${kind} register: grand total ${k} is the same with Yes and No`).toBe(yes[kind][k]);
    }
  });

  await rs.home(app);
});
