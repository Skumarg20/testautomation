// FE_IT_024: Hiding a column (e.g. HSN) in Print Setting removes it from print but not from the totals   (P2, Functional)
// Expected: no HSN column in the QA_IT_NoHSN_<run> preview; taxable value, GST and total equal in both previews and equal to
//           the bill.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Chemist; copy of 'Chemist Billing' with HSN/SAC unticked ([id="cus_hsn-control"], read live in FE_ID_018);
// bill QA_Party_Debtor, QA_Item_GST12 x 2. Clean-up: the copy is deleted.
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

const after = (text: string, label: RegExp) => { const m = tpl.flat(text).match(new RegExp(`${label.source}[^\\d]{0,40}(\\d[\\d,]*\\.\\d{2})`, 'i')); return m ? m[1] : null; };

test('Hidden HSN column keeps the totals → Customise Chemist Billing → Item table → untick HSN → Save as QA_IT_NoHSN_<run> → sale bill QA_Item_GST12 x 2 → Preview with it and with the default → no HSN, same taxable, GST and total = bill',
  { tag: ['@FE_IT_024', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_024', createsData: true });
  const page = app.page;
  const name = tpl.runName('QA_IT_NoHSN');
  await id.enterCompany(app, tpl.COMPANY);
  try {
    await tpl.openTemplates(app, 'Sale Bill');
    const def = await tpl.defaultCard(page);
    // 1. Customise > Item table > untick HSN > Save as QA_IT_NoHSN_<run>
    await tpl.customise(app, 'predef', 'Chemist Billing');
    await page.locator('ngb-modal-window a[href="#itemtable"]').click();
    await app.sleep(1);
    const hsn = page.locator('ngb-modal-window [id="cus_hsn-control"]');
    if (await hsn.isChecked()) await hsn.click();
    await expect(hsn, 'HSN unticked').not.toBeChecked();
    await tpl.saveAs(app, name);
    // 2. Save the bill; Preview with QA_IT_NoHSN_<run> and with the default template
    await tpl.chemistBill(app, tpl.PARTY, { qty: '2' });
    const label = (await id.printFormats(page)).find((o) => o.toLowerCase() === name.toLowerCase());
    expect(label, `${name} offered`).toBeTruthy();
    const noHsn = await id.previewWith(app, label!);
    await app.screenshot('FE_IT_024_nohsn');
    const withHsn = await id.previewWith(app, def!.name);
    await app.screenshot('FE_IT_024_default');
    await tpl.leavePrint(app);
    const bill = await tpl.latestBill(app, tpl.PARTY);
    expect(tpl.flat(noHsn), 'no HSN column').not.toMatch(/\bHSN\b/i);
    expect(tpl.flat(withHsn), 'the default template prints HSN').toMatch(/\bHSN\b/i);
    // TODO live: the labels of taxable value / GST lines of the two templates
    for (const [what, re] of [['taxable value', /Taxable/], ['GST', /(?:Total\s*)?GST/]] as [string, RegExp][]) {
      expect.soft(after(noHsn, re), `${what} equal in both previews`).toBe(after(withHsn, re));
    }
    expect.soft(tpl.money(noHsn), `total ${bill.amount} in the QA_IT_NoHSN preview`).toContain(bill.amount);
    expect.soft(tpl.money(withHsn), `total ${bill.amount} in the default preview`).toContain(bill.amount);
  } finally {
    await tpl.dropCustom(page, 'Sale Bill', name);
  }
});
