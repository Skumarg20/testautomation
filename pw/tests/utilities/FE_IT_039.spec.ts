// FE_IT_039: Printed Grand Total on Thermal formats equals the saved Invoice Value when the bill has a bill discount   (P1, Edge)
// Expected: printed Grand Total equals the saved Invoice Value.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Conflict). Module: utilities (Invoice Template)
// CONFLICT: the TC_GRBI_086 app run saw Invoice Value 215.99 on screen vs printed Grand Total 216.00; no source states which
// is right. The case asserts the Expected Result (equal) and records both values.
// Company QA GST Grocery; 2 x QA_Item_GST12 at M.R.P 120, Bill Discount 10% (TC_GRBI_086 steps).
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

const grand = (text: string) => { const m = tpl.flat(text).match(/Grand\s*Total[^\d]{0,30}(\d[\d,]*\.\d{2})/i); return m ? Number(m[1].replace(/,/g, '')) : null; };

test('Thermal Grand Total = Invoice Value with bill discount → QA GST Grocery → 2 x QA_Item_GST12 (M.R.P 120) → Bill Discount 10% → Invoice Value noted → Save → Thermal → Preview Grand Total → Thermal 3-Inch → Preview Grand Total → both equal the Invoice Value',
  { tag: ['@FE_IT_039', '@p1', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_039', createsData: true });
  const page = app.page;
  await id.enterCompany(app, 'QA GST Grocery');
  // 1. Save the bill; Invoice Value
  const value = await tpl.groceryBill(app, { qty: 2, billDiscount: 10 });
  // 2-3. Thermal and Thermal 3-Inch: Preview, Grand Total
  for (const f of ['Thermal', 'Thermal 3-Inch']) {
    const text = await id.previewWith(app, f);
    const g = grand(text);
    await app.note(`RESULT FE_IT_039: ${f}: printed Grand Total ${g} vs Invoice Value ${value}`);
    await app.screenshot(`FE_IT_039_${f.replace(/\W+/g, '_')}`);
    expect.soft(g, `${f}: printed Grand Total = saved Invoice Value ${value}`).toBe(value);
  }
  await tpl.leavePrint(app);
});
