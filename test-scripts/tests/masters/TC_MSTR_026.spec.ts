// TC_MSTR_026: Product name max length   (P2; scenario IM-15)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Tracker: SharePoint MargBooks_QA_Tracker_Date_Wise.xlsx, sheet 'Testing Team', row 554 (Priyanka Dixit): remark
//   "Working fine".
// Rewritten 16-Dec-2026 over the old AI script (never run).
// Test data the script makes itself: a 120-character name per run: 'QA<ddHHmmss>-' and then 'ABCDEFGHI-' repeated,
// cut to 120 characters (the sheet: "ABCDEFGHI- twelve times"; the time makes it new each run and searchable).
// Expected (the sheet): "Product stops at its limit (expected 100 characters) with no error or crash"; "The saved name
//   equals the text kept in the field"; "If more than 100 characters are accepted, saving must not fail with a server
//   error". The 100 is marked UNVERIFIED in the sheet (it is the Product column of the Excel-import temp table, not the
//   item form). The field's limit is its own maxlength: the spec reads it and asserts the field stops there (all 120
//   characters when the box has no maxlength below 120), then the sheet's other two lines.
// Live 30-Dec-2026 (baseline run, anuj): the box kept all 120 characters, the save gave "Record saved successfully" and
//   the Item List showed the same 120 characters (only the draft's fixed 100 failed). PROBE_F1_1: #txtProduct has
//   maxlength 200 (input mask characterWithHash), so a 120-character text is kept whole.
// Company: QA GST Billing General (the sheet: "any QA trade company works").
// Destructive: creates the item and deletes it at the end (the sheet: "delete the item after").
// Written 16-Dec-2026 from the sheet steps; fixed 30-Dec-2026 by tracker agent F1 (STATUS_F1.md has the live result).
// Live status 30-Dec-2026: PASS - runs/F1_2/ajay/TC_MSTR_026-1 (21:27, QA GST Billing General, login ajay) (artifacts/tracker_2026-12-30).
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as f1 from '../../lib/trackerF1Steps';

const m8 = f1.m8;

test('Product name max length → Item List → F2 → paste a 120-character Product → the field stops at its limit (no error) → Unit / HSN / Tax Category / Company → F10 → opening No → saved without a server error → the Item List shows exactly the kept text → item deleted after',
  { tag: ['@TC_MSTR_026', '@p2', '@masters', '@item-master', '@boundary'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_026', createsData: true });
  const start = `QA${os.freshName('x').slice(-8)}-`;
  const long = (start + 'ABCDEFGHI-'.repeat(12)).slice(0, 120);
  let kept = '';
  let limit = -1;

  try {
  await test.step('1. Open Master > Inventory Master > Item (the "Item List" window opens)', async () => {
    await app.useCompany(os.COMPANY);
    await m8.itemList(app);
  });
  await test.step('2. Press F2 or click "Create" (the "Create Item" window opens with Product empty)', async () => {
    await m8.createForm(app);
    await app.assertValue('#txtProduct', '');
    limit = await app.page.locator('#txtProduct').first().evaluate((e) => (e as HTMLInputElement).maxLength).catch(() => -1);
    await app.note(`Product box maxlength: ${limit > 0 ? limit : 'none'}`);
  });
  await test.step('3. In Product paste a 120-character text (e.g. ABCDEFGHI- twelve times)', async () => {
    expect(long.length, 'the text is 120 characters').toBe(120);
    await app.fill('#txtProduct', long, { note: 'Product: 120 characters' });
  });
  await test.step('4. Count how many characters the field kept', async () => {
    kept = await app.readValue('#txtProduct', 'kept');
    const want = limit > 0 && limit < 120 ? limit : 120;
    await app.note(`Product kept ${kept.length} characters (box limit ${limit > 0 ? limit : 'none'}; the sheet's unverified guess was 100)`);
    if (!app.failed) {
      expect(long.startsWith(kept), 'the field keeps the start of the text').toBe(true);
      // Product stops at its limit with no error or crash
      expect(kept.length, `characters kept by Product (its limit: ${limit > 0 ? limit : 'none'})`).toBe(want);
    }
  });
  await test.step('5. Fill the other mandatory fields', async () => {
    await m8.pick(app, '#unit', 'PCS', 'PCS');
    await app.assertValue('#unit', 'PCS');
    await m8.pick(app, '#hsn', '12345678', '12345678');
    await m8.pick(app, '#taxxCategory', 'GST Sale - 12', 'GST Sale - 12%');
    await app.assertValue('#taxxCategory', 'GST Sale - 12%');
    await m8.company(app);
    await app.assertValue('#txtProduct', kept, { note: 'Product still the kept text' });
  });
  await test.step('6-7. Press F10 (or click "Save"); when the alert "Do you want to add item Opening" appears, click "No"', async () => {
    const read = f1.toasts(app);
    await m8.saveNoOpening(app);   // asserts "Record saved successfully"
    // saving must not fail with a server error
    if (!app.failed) expect(await read(), 'toasts of the save').not.toMatch(/error|fail|exception|wrong/i);
    await m8.leaveItemForm(app);
  });
  await test.step('8. Search the start of the name in the Item List and read the stored name; delete the item after', async () => {
    await m8.itemList(app, start);
    const names = await f1.namesStarting(app, start);
    await app.note(`Stored: ${JSON.stringify(names.map((n) => `${n.length} chars`))}`);
    // The saved name equals the text kept in the field
    if (!app.failed) expect(names, 'stored name(s) starting with the typed start').toEqual([kept]);
    await app.screenshot('TC_MSTR_026');
    await m8.removeItem(app, kept);
    await m8.itemList(app, start);
    if (!app.failed) expect(await m8.rowCount(app, kept), 'the item is deleted after').toBe(0);
  });

  } finally {
  await app.cleanup(async () => {
    await m8.leaveItemForm(app);
    if (kept) await m8.removeItem(app, kept);
    await os.home(app);
  });
  }
});
