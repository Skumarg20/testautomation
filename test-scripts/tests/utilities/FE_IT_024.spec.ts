// FE_IT_024: Hiding a column (e.g. HSN) in Print Setting removes it from print but not from the totals   (P2, Functional)
// Expected: no HSN column in the QA_IT_NoHSN_<run> preview; taxable value, GST and total equal in both previews and equal to
//           the bill.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template". Module: utilities (Invoice Template)
// Reviewer (Template 2.xlsx, 'Not Proper'): 'Exact tab name and column name (HSN/SAC) are missing'. Correct Steps, word for word,
// are the test steps below. Company QA GST Chemist; 'default template' as FE_IT_023 (the predefined card, never a renamed company
// default); HSN/SAC tick [id="cus_hsn-control"] in the Item Table tab (read live in FE_ID_017/018); bill QA_Party_Debtor,
// QA_Item_GST12 x 2. Clean-up: the copy is deleted.
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

const after = (text: string, label: RegExp) => { const m = tpl.flat(text).match(new RegExp(`${label.source}[^\\d]{0,40}(\\d[\\d,]*\\.\\d{2})`, 'i')); return m ? m[1] : null; };

test('Hidden HSN/SAC column keeps the totals → default template → pencil (Template Studio) → Item Table: untick HSN/SAC → Save as Template QA_IT_NoHSN_<run> → sale bill QA_Item_GST12 x 2 → Preview with both → no HSN, same taxable, GST and total',
  { tag: ['@FE_IT_024', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_024', createsData: true });
  const page = app.page;
  const name = tpl.runName('QA_IT_NoHSN');
  let def: { area: tpl.Area; name: string } | null = null;
  let noHsn = '', withHsn = '';
  await id.enterCompany(app, tpl.COMPANY);
  try {
    await test.step('1. Dashboard > Utilities & Tools > Invoice Template > Sale Bill > default template. Click the pencil (Customize) icon to open Template Studio', async () => {
      await tpl.openTemplates(app, 'Sale Bill');
      def = await tpl.defaultCard(page);
      expect(def, 'a Sale Bill default is marked').not.toBeNull();
      const src = await tpl.defaultSource(app, 'Chemist Billing');
      await app.note(`Default Sale Bill template '${src.default}'; customising the predefined '${src.name}'`);
      await tpl.customise(app, src.area, src.name);
    });

    await test.step("2. In Item Table tab, untick 'HSN/SAC'", async () => {
      await tpl.studioTab(app, 'itemtable');
      const hsn = page.locator('ngb-modal-window [id="cus_hsn-control"]');
      if (await hsn.isChecked()) await hsn.click();
      await expect(hsn, 'HSN/SAC unticked').not.toBeChecked();
    });

    await test.step("3. Tick 'Save as Template', name it QA_IT_NoHSN_<run>, Save", async () => {
      await tpl.saveAsTemplate(app, name);
    });

    await test.step('4. Sale > Bill (Alt+N) > add party and item > press F10 to save (QA_Item_GST12 x 2)', async () => {
      await tpl.chemistBill(app, tpl.PARTY, { qty: '2' });
    });

    await test.step('5. Preview with both templates: new one has no HSN column; taxable value, GST and total are the same', async () => {
      // 17-Dec-2026 (r31): the Sale Bill list draws only the rows in view and 'latest' gave bill 0000104 (134.00); the total
      // of the bill this run saved is its Invoice Value on the bill form behind the Print window
      const bill = { no: tpl.lastBillNo, amount: await tpl.invoiceValue(app) };
      expect(bill.amount, 'the Invoice Value of the saved bill was read').toBeGreaterThan(0);
      const label = (await id.printFormats(page)).find((o) => o.toLowerCase() === name.toLowerCase());
      expect(label, `${name} offered`).toBeTruthy();
      noHsn = await tpl.previewFormat(app, label!);
      await app.screenshot('FE_IT_024_nohsn');
      withHsn = await tpl.previewFormat(app, def!.name);
      await app.screenshot('FE_IT_024_default');
      await tpl.leavePrint(app);
      expect(tpl.flat(noHsn), 'no HSN column').not.toMatch(/\bHSN\b/i);
      expect(tpl.flat(withHsn), 'the default template prints HSN').toMatch(/\bHSN\b/i);
      for (const [what, re] of [['taxable value', /Taxable/], ['GST', /(?:Total\s*)?GST/]] as [string, RegExp][]) {
        expect.soft(after(noHsn, re), `${what} equal in both previews`).toBe(after(withHsn, re));
      }
      expect.soft(tpl.money(noHsn), `total ${bill.amount} in the QA_IT_NoHSN preview`).toContain(bill.amount);
      expect.soft(tpl.money(withHsn), `total ${bill.amount} in the default preview`).toContain(bill.amount);
    });
  } finally {
    await tpl.dropCustom(page, 'Sale Bill', name);
    // 17-Dec-2026 (r31): 'Save as Template' made the new copy the company default (FE_IT_026 r21 screenshot), so deleting the
    // copy left QA GST Chemist with no Sale Bill default; put the default noted at the start back when it moved
    await tpl.openTemplates(app, 'Sale Bill').catch(() => undefined);
    const now = await tpl.defaultCard(page).catch(() => null);
    await app.note(`Sale Bill default at the end: ${JSON.stringify(now)} (start: ${JSON.stringify(def)})`);
    const was = def as { area: tpl.Area; name: string } | null;
    if (was && JSON.stringify(now) !== JSON.stringify(was)) {
      await app.note(`DEFAULT MOVED (was ${was.name}): putting it back`);
      await tpl.setAsDefault(app, was.area, was.name).catch(() => undefined);
    }
  }
});
