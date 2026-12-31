// TC_MSTR_024: Duplicates allowed, same name but different item code still shows a duplicate error   (P2; scenario IM-14d, Jira MBC-17131)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Tracker: SharePoint MargBooks_QA_Tracker_Date_Wise.xlsx, sheet 'Testing Team', row 553 (Priyanka Dixit): remark
//   "Working fine, In mentioned case system allow to saved the duplicate item."
// Rewritten 16-Dec-2026 over the old AI script (never run).
// Settings (precondition): Control Room "Item Code Required?" and "Product Name Duplicate Allowed?" = Yes, through
// app.ensureSetting after their values are read; step 12 sets both back, and the fixture puts them back on a failure.
// Data note: the sheet's "Item Code Required? = Yes" is the option "Item code" (the options seen live in TC_CMAS_063 /
// sales TC_076 are Item code / Only Transaction / No).
// Rule (code): CreateItemComponent.checkDuplicate returns true at once when duplicates are allowed AND Item Code is on.
// Test data the script makes itself: QA_Code_MSTR024_<time> with Item Code Q1<time> (the sheet's QA01), then the
// second item of the same name with Item Code Q2<time> (the sheet's QA02): fresh codes, so no earlier item has them.
// QUESTION: the title says "still shows a duplicate error" (the reported defect); the sheet's expected result is the correct
// behaviour: the second item saves. The sheet's expected result is asserted (a duplicate error = the regression).
// Live 30-Dec-2026 (baseline run, anuj): the precondition item saved, but the draft checked the save toast the moment the
//   opening question showed (the toast comes a moment later): saves now go through lib/trackerM8Steps saveNoOpening,
//   which reads the recorded toasts for up to 6 s.
// Company: QA GST Billing General (the sheet: "any QA trade company works").
// Destructive: creates two items (deleted at the end) and changes two company-wide settings (put back).
// Written 16-Dec-2026 from the sheet steps; fixed 30-Dec-2026 by tracker agent F1 (STATUS_F1.md has the live result).
// Live status 30-Dec-2026: PASS - runs/F1_2/ajay/TC_MSTR_024-1 (17:38, QA GST Billing General, login ajay) (artifacts/tracker_2026-12-30).
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as cr from '../../lib/controlRoom';
import * as f1 from '../../lib/trackerF1Steps';

const m8 = f1.m8;
const DUP = 'Product Name Duplicate Allowed?';
const CODE = 'Item Code Required?';

test('Duplicates allowed, same name but different item code still shows a duplicate error → "Item Code Required?" = Item code and "Product Name Duplicate Allowed?" = Yes, QA-<ddmm>-Code saved with Item Code QA01 → F2, Item Code QA02, same Product, Unit / HSN / Tax Category / Company → F10 → "Record saved successfully" (no duplicate error) → two rows listed → settings restored',
  { tag: ['@TC_MSTR_024', '@p2', '@masters', '@item-master', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_024', createsData: true });
  const name = os.freshName('QA_Code_MSTR024');
  const stamp = name.slice(-8);
  const code1 = `Q1${stamp}`;
  const code2 = `Q2${stamp}`;
  const orig: Record<string, string> = {};
  let said = '';

  /** Item Code box: type `code` over whatever the app put in it. */
  const itemCode = async (code: string) => {
    await app.click('#txtItemCode');
    await app.press('Control+a', { target: '#txtItemCode' });
    await app.fill('#txtItemCode', code, { note: `Item Code ${code}` });
    await app.assertValue('#txtItemCode', code);
  };

  try {
  await test.step('Precondition: "Item Code Required?" = Yes and "Product Name Duplicate Allowed?" = Yes (old values noted); item QA-<ddmm>-Code saved with Item Code QA01', async () => {
    await app.useCompany(os.COMPANY);
    if (!app.failed) {
      orig[CODE] = (await cr.readSetting(app.page, CODE)).value;
      orig[DUP] = (await cr.readSetting(app.page, DUP)).value;
    }
    await app.note(`before the case: ${CODE} ${orig[CODE]}, ${DUP} ${orig[DUP]}`);
    await app.ensureSetting(`${CODE} = Item code`);
    await app.ensureSetting(`${DUP} = Yes`);
    await m8.itemList(app);
    await m8.createForm(app);
    await itemCode(code1);
    await m8.mandatory(app, name);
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
  await test.step('3. In Item Code type QA02', async () => {
    await itemCode(code2);
  });
  await test.step('4-8. In Product type QA-<ddmm>-Code; Unit PCS, HSN/SAC 12345678, Tax Category GST Sale - 12%, Company Others', async () => {
    await m8.mandatory(app, name);
    await app.assertValue('#txtItemCode', code2, { note: 'Item Code still QA02' });
  });
  await test.step('9-10. Press F10 (or click "Save"); read the toast', async () => {
    const read = f1.toasts(app);
    await app.press('F10', { note: 'F10 Save the second item' });
    said = await f1.said(app, read, /saved successfully|duplicate|already|exist|Packing Is Required/i, 8000);
    await app.note(`After F10: ${said || '(nothing)'}`);
    await app.screenshot('TC_MSTR_024');
    // Correct: the second item saves ("Record saved successfully") because Item Code differs;
    // a duplicate error instead = regression of the reported defect
    if (!app.failed) {
      expect(said, 'no duplicate error (regression of MBC-17131)').not.toMatch(/duplicate|already exist/i);
      expect(said, '"Record saved successfully"').toMatch(/Record saved successfully/i);
    }
    await app.click('#btnNo', { insideModal: true, optional: true, ifText: 'Do you want to add item Opening', note: 'Opening: No' });
    await app.sleep(2);
    await m8.leaveItemForm(app);
  });
  await test.step('11. Search QA-<ddmm>-Code in the Item List', async () => {
    await m8.itemList(app, name);
    // two rows are listed
    if (!app.failed) expect(await m8.rowCount(app, name), `${name} rows`).toBe(2);
  });

  } finally {
  await app.cleanup(async () => {
    await m8.leaveItemForm(app);
    await m8.removeItem(app, name);
    await test.step('12. Restore both settings', async () => {
      if (orig[DUP]) await app.setSetting(`${DUP} = ${orig[DUP]}`);
      if (orig[CODE]) await app.setSetting(`${CODE} = ${orig[CODE]}`);
    });
    await os.home(app);
  });
  }
});
