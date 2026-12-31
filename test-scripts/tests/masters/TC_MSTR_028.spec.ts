// TC_MSTR_028: Leading/trailing spaces and mixed case in Product name vs duplicate check   (P2; scenario IM-15c)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Tracker: SharePoint MargBooks_QA_Tracker_Date_Wise.xlsx, sheet 'Testing Team', row 556 (Priyanka Dixit): remark
//   "Space will consider as different product name".
// Rewritten 16-Dec-2026 over the old AI script (never run).
// Setting (precondition): Control Room "Product Name Duplicate Allowed?" = No (default) through app.ensureSetting; the
// fixture puts it back after the test.
// Test data the script makes itself: QA_Case_MSTR028_<time> saved with no packing (the sheet's QA-<ddmm>-Case); the case
// types "  qa_case_mstr028_<time>  " (lower case, spaces before and after).
// Expected (the sheet): "treated as a duplicate ('Packing Is Required For Duplicate Product Names') because spaces are
//   trimmed and case is ignored"; "If it saves, note whether the spaces were kept in the Item List and record it as a
//   finding". The sheet marks case-insensitivity and trimming UNVERIFIED; its expected result is asserted, and when the
//   item saves the spec records how the name was stored (the finding) before it fails.
// Live 30-Dec-2026 (baseline run, anuj): the precondition item saved, but the draft checked the save toast the moment the
//   opening question showed: saves now go through lib/trackerM8Steps saveNoOpening (reads the recorded toasts for 6 s).
// Company: QA GST Billing General (the sheet: "any QA trade company works").
// Destructive: creates the first item (and the second only when the check is missing); both deleted at the end.
// Written 16-Dec-2026 from the sheet steps; fixed 30-Dec-2026 by tracker agent F1 (STATUS_F1.md has the live result).
// Live status 30-Dec-2026: PASS - runs/F1_3/ajay/TC_MSTR_028-1 (16:30, QA GST Billing General, login ajay) (artifacts/tracker_2026-12-30).
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as f1 from '../../lib/trackerF1Steps';

const m8 = f1.m8;

test('Leading/trailing spaces and mixed case in Product name vs duplicate check → "Product Name Duplicate Allowed?" = No, QA-<ddmm>-Case saved with no packing → F2, Product "  qa-<ddmm>-case  " (lower case, spaces around), other mandatory fields, Packing empty → F10 → treated as a duplicate ("Packing Is Required For Duplicate Product Names"), not saved → Item List has only the first item',
  { tag: ['@TC_MSTR_028', '@p2', '@masters', '@item-master'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_028', createsData: true });
  const item = os.freshName('QA_Case_MSTR028');
  const lower = item.toLowerCase();
  const typed = `  ${lower}  `;
  let saidF10 = '';
  const api = m8.watchApi(app, /item\/(CheckItem|Save)/i);

  try {
  await test.step('Precondition: "Product Name Duplicate Allowed?" = No; item QA-<ddmm>-Case saved with no packing', async () => {
    await app.useCompany(os.COMPANY);
    await app.ensureSetting('Product Name Duplicate Allowed? = No');
    await m8.itemList(app);
    await m8.createForm(app);
    await m8.mandatory(app, item);
    await app.assertValue('#txtPacking', '', { note: 'no packing' });
    await m8.saveNoOpening(app);
    await m8.leaveItemForm(app);
    await os.home(app);
  });
  await test.step('1. Open Master > Inventory Master > Item (the "Item List" window opens)', async () => {
    await m8.itemList(app);
  });
  await test.step('2. Press F2 or click "Create" (the "Create Item" window opens with Product empty)', async () => {
    await m8.createForm(app);
    await app.assertValue('#txtProduct', '');
  });
  await test.step('3. In Product type "  qa-<ddmm>-case  " (lower case, spaces before and after)', async () => {
    await app.fill('#txtProduct', typed, { note: `Product "${typed}"` });
    const v = await app.page.locator('#txtProduct').first().inputValue().catch(() => '');
    await app.note(`Product box holds "${v}"`);
  });
  await test.step('4. Fill the other mandatory fields, leave Packing empty', async () => {
    await m8.pick(app, '#unit', 'PCS', 'PCS');
    await app.assertValue('#unit', 'PCS');
    await m8.pick(app, '#hsn', '12345678', '12345678');
    await m8.pick(app, '#taxxCategory', 'GST Sale - 12', 'GST Sale - 12%');
    await app.assertValue('#taxxCategory', 'GST Sale - 12%');
    await m8.company(app);
    await app.assertValue('#txtPacking', '');
  });
  await test.step('5-6. Press F10 (or click "Save"); read the toast', async () => {
    const read = f1.toasts(app);
    await app.press('F10', { note: 'F10 Save' });
    saidF10 = await f1.said(app, read, /saved successfully|Packing Is Required|duplicate|already|exist/i, 8000);
    await app.note(`After F10: ${saidF10 || '(nothing)'}; calls: ${api.join(' ; ')}`);
    await app.screenshot('TC_MSTR_028');
    await app.click('#btnNo', { insideModal: true, optional: true, ifText: 'Do you want to add item Opening', note: 'Opening: No (only when it saved)' });
    await app.sleep(1.5);
    await m8.leaveItemForm(app);
  });
  await test.step('7. Search the name in the Item List', async () => {
    await m8.itemList(app, lower.trim());
    const names = await app.page.evaluate((n) => [...document.querySelectorAll('[role=row][row-index] [col-id="Product"]')]
      .map((c) => (c as HTMLElement).innerText || '').filter((t) => t.trim().toLowerCase() === n), lower).catch(() => [] as string[]);
    await app.note(`Rows of the name (any case / spaces): ${JSON.stringify(names)} (stored text as JSON, so kept spaces show)`);
    if (!app.failed) {
      // Expected: treated as a duplicate ("Packing Is Required For Duplicate Product Names")
      expect(saidF10, 'F10: treated as a duplicate ("Packing Is Required For Duplicate Product Names")').toMatch(/Packing Is Required For Duplicate Product Names/i);
      expect(saidF10, 'F10: not saved').not.toMatch(/saved successfully/i);
      expect(names.map((t) => t.trim()), 'only the first item: the spaced lower-case one was not saved').toEqual([item]);
    }
  });

  } finally {
  await app.cleanup(async () => {
    await m8.leaveItemForm(app);
    await m8.removeItem(app, item);
    await m8.removeItem(app, lower);   // only there when it was saved (a finding)
    await os.home(app);
  });
  }
});
