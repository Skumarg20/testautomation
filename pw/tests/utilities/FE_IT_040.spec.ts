// FE_IT_040: Thermal invoice prints Total MRP and Savings = Total MRP - Net amount   (P2, Functional)
// Expected: Total MRP 200.00; Net 180.00; Savings 20.00.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Conflict). Module: utilities (Invoice Template)
// CONFLICT: Jira (MBC-17681, MBC-14292, MBC-16539, MBC-16823) says the Thermal template carries Total MRP / Savings; the
// TC_GRBI_086 run found no such line on the predefined Thermal and Thermal 3-Inch prints. Precondition: a thermal template
// that carries the Total MRP / Savings fields (MB_SAVINGS_TEMPLATE, else the first offered format whose preview has 'Savings').
// Company QA GST Grocery. Data: item A qty 2 M.R.P 50 rate 45; item B qty 1 M.R.P 100 rate 90.
// TODO live: items with those M.R.Ps (MB_ITEM_MRP50 / MB_ITEM_MRP100, defaults QA_Item_MRP50 / QA_Item_MRP100) must exist.
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

const ITEM_A = process.env.MB_ITEM_MRP50 || 'QA_Item_MRP50';
const ITEM_B = process.env.MB_ITEM_MRP100 || 'QA_Item_MRP100';
const after = (text: string, label: string) => { const m = tpl.flat(text).match(new RegExp(`${label}[^\\d]{0,30}(\\d[\\d,]*\\.\\d{2})`, 'i')); return m ? Number(m[1].replace(/,/g, '')) : null; };

test('Thermal Total MRP and Savings → QA GST Grocery → item A 2 x 45 (M.R.P 50) + item B 1 x 90 (M.R.P 100) → Save → thermal template with Total MRP / Savings → Preview → Total MRP 200.00, Net 180.00, Savings 20.00',
  { tag: ['@FE_IT_040', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_040', createsData: true });
  const page = app.page;
  await id.enterCompany(app, 'QA GST Grocery');
  // 1. Save the bill
  await tpl.groceryBill(app, { lines: [{ item: ITEM_A, qty: 2, rate: 45 }, { item: ITEM_B, qty: 1, rate: 90 }] });
  // Print with the thermal template that carries the fields; Preview
  const formats = await id.printFormats(page);
  const wanted = process.env.MB_SAVINGS_TEMPLATE;
  let text = '';
  let used = '';
  for (const f of wanted ? [wanted] : formats.filter((x) => /thermal/i.test(x))) {
    const t = await id.previewWith(app, f);
    if (/Savings/i.test(t) || wanted) { text = t; used = f; break; }
  }
  await app.screenshot('FE_IT_040');
  await tpl.leavePrint(app);
  await app.note(`RESULT FE_IT_040: template '${used || '(none with Savings)'}' of [${formats.join(', ')}]: Total MRP ${after(text, 'Total\\s*M\\.?R\\.?P')}, Net ${after(text, 'Net')}, Savings ${after(text, 'Savings')}`);
  expect(used, 'precondition: a thermal template that prints Total MRP / Savings (Conflict: predefined thermal formats do not)').not.toBe('');
  expect.soft(after(text, 'Total\\s*M\\.?R\\.?P'), 'Total MRP').toBe(200);
  expect.soft(after(text, 'Net'), 'Net').toBe(180);
  expect.soft(after(text, 'Savings'), 'Savings = Total MRP - Net').toBe(20);
});
