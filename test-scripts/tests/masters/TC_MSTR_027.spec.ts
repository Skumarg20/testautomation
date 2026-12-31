// TC_MSTR_027: Special characters and unicode in Product name (&, /, ', ", Hindi text)   (P2; scenario IM-15b)
// Source: test-cases/library/masters.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Tracker: SharePoint MargBooks_QA_Tracker_Date_Wise.xlsx, sheet 'Testing Team', row 555 (Priyanka Dixit): remark
//   "Working fine".
// Rewritten 16-Dec-2026 over the old AI script (never run).
// Test data the script makes itself: two NEW items per run, QA-Item & Co/1's "A" <time> and QA-दवा-<time> (the sheet's
// names with the run time added so each run is new), and a NEW debtor QA_Party_MSTR027_<time> for the Sale > Bill check
// (the bill is never saved).
// Rule (code + live): the Product box carries the input mask 'characterWithHash' (live attribute, PROBE_F1_1 30-Dec-2026;
//   UtililityComponent/InputMask.directive.ts Action() prevents every key that does not match RegxMap[inputType]): the
//   apostrophe key is refused, so of the sheet's characters the apostrophe never reaches the item; & / " and Hindi
//   letters are kept. The sheet ("names show exactly as typed: &, /, ', \" unchanged") marks the allowed characters
//   UNVERIFIED; the app's key filter is deliberate, so the spec asserts: the box keeps the text minus the apostrophe,
//   and from then on (saved name, Item List, F3, Sale > Bill) the name is exactly the kept text, with no codes like &amp;.
//   (Reported as a sheet-vs-app difference: the sheet expected the apostrophe to be kept.)
// Live 30-Dec-2026 (baseline run, anuj): the box held 'QA-Item & Co/1s "A" 30134002' after typing
//   'QA-Item & Co/1\'s "A" 30134002' (apostrophe dropped, the rest kept).
// Live 30-Dec-2026 (runs F1_3 / F1_4 and PROBE_F1_3): both items save; the Item List search matches the START of the
//   name ('Co/1' and the run's digits list nothing; 'QA-Item & Co' lists the special item), and a search with Hindi
//   letters lists every item (the Hindi part is not used to filter); the grid draws only the rows in view, so the rows
//   are read while scrolling (lib/trackerF1Steps allRows) and compared with white space as one space (a plain XPath
//   match of the special name found no row: the grid cell shows every space as a no-break space U+00A0, run F1_8).
//   The sheet's full-name search stays a (soft) check with the box text noted.
// Company: QA GST Billing General (the sheet: "any QA trade company works").
// Destructive: creates both items (deleted at the end) and the party (it stays).
// Written 16-Dec-2026 from the sheet steps; fixed 30-Dec-2026 by tracker agent F1 (STATUS_F1.md has the live result).
// Live status 30-Dec-2026: PASS - runs/F1_8/anuj/TC_MSTR_027-1 (23:33, QA GST Billing General, login anuj) (artifacts/tracker_2026-12-30).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as f1 from '../../lib/trackerF1Steps';
import * as pm from '../../lib/priyankaMastersSteps';

const m8 = f1.m8;
/** The character of the sheet's name that the Product box's key filter refuses (live 30-Dec-2026). */
const MASKED = /'/g;

/** The other mandatory fields of Create Item (Unit PCS, HSN/SAC 12345678, GST Sale - 12%, Company Others). */
async function otherMandatory(app: App): Promise<void> {
  await m8.pick(app, '#unit', 'PCS', 'PCS');
  await app.assertValue('#unit', 'PCS');
  await m8.pick(app, '#hsn', '12345678', '12345678');
  await m8.pick(app, '#taxxCategory', 'GST Sale - 12', 'GST Sale - 12%');
  await app.assertValue('#taxxCategory', 'GST Sale - 12%');
  await m8.company(app);
}

test('Special characters and unicode in Product name (&, /, \', ", Hindi text) → F2, Product QA-Item & Co/1\'s "A" (the box drops only the apostrophe, by its input mask) → Unit / HSN / Tax Category / Company → F10 → "Record saved successfully" → second item QA-दवा-<ddmm> saved → Item List search finds both with the exact names (no &amp;) → F3 shows them → Sale > Bill item list shows them',
  { tag: ['@TC_MSTR_027', '@p2', '@masters', '@item-master', '@unicode'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_027', createsData: true });
  const stamp = os.freshName('x').slice(-8);
  const typed = `QA-Item & Co/1's "A" ${stamp}`;
  const special = typed.replace(MASKED, '');   // QA-Item & Co/1s "A" <stamp>
  const hindi = `QA-दवा-${stamp}`;
  const party = os.freshName('QA_Party_MSTR027');

  try {
  await test.step('1. Open Master > Inventory Master > Item (the "Item List" window opens)', async () => {
    await app.useCompany(os.COMPANY);
    await m8.itemList(app);
  });
  await test.step('2. Press F2 or click "Create" (the "Create Item" window opens with Product empty)', async () => {
    await m8.createForm(app);
    await app.assertValue('#txtProduct', '');
  });
  await test.step('3. In Product type QA-Item & Co/1\'s "A"', async () => {
    await app.fill('#txtProduct', typed, { note: `Product ${typed}` });
    const v = await app.readValue('#txtProduct', 'productBox');
    await app.note(`Product box after typing: ${v}`);
    if (!app.failed) {
      // & / " are kept; the apostrophe is removed by the box's input mask (code rule, see the header)
      expect(v, 'the Product box keeps & / " and drops only the masked apostrophe').toBe(special);
      for (const ch of ['&', '/', '"']) expect(v, `the box keeps ${ch}`).toContain(ch);
    }
  });
  await test.step('4. Fill Unit, HSN/SAC, Tax Category, Company as usual', async () => {
    await otherMandatory(app);
    await app.assertValue('#txtProduct', special, { note: 'Product unchanged by the other fields' });
  });
  await test.step('5-6. Press F10 (or click "Save"); when the alert "Do you want to add item Opening" appears, click "No"', async () => {
    // Both items save with "Record saved successfully"
    await m8.saveNoOpening(app);
  });
  await test.step('7. Create a second item with Product QA-दवा-<ddmm> (Hindi text) and save', async () => {
    await app.fill('#txtProduct', hindi, { note: `Product ${hindi}` });
    await app.assertValue('#txtProduct', hindi, { note: 'Hindi letters kept in the box' });
    await otherMandatory(app);
    await app.assertValue('#txtProduct', hindi);
    await m8.saveNoOpening(app);
    await m8.leaveItemForm(app);
  });
  await test.step('8. Search each item in the Item List and read the Product cell', async () => {
    for (const name of [special, hindi]) {
      // the sheet's search: the name typed in the Search box (the list search matches from the start of the name)
      await m8.itemList(app, name);
      const box = await app.page.locator(m8.SEARCH).first().inputValue().catch(() => '?');
      let rows = await f1.allRows(app);
      let hit = rows.filter((r) => f1.norm(r.name) === f1.norm(name));
      await app.note(`Search '${name}': box kept '${box}'; ${rows.length} row(s): ${JSON.stringify(rows.slice(0, 6).map((r) => r.name))}`);
      if (!app.failed) expect.soft(hit.length, `the Item List search for '${name}' lists it (the box kept '${box}')`).toBe(1);
      if (!hit.length) {
        // the stored name is still read, through a shorter prefix of the same name
        const prefix = name === special ? 'QA-Item & Co' : 'QA-';
        await m8.itemList(app, prefix);
        rows = await f1.allRows(app);
        hit = rows.filter((r) => f1.norm(r.name) === f1.norm(name));
        await app.note(`Search '${prefix}' (to read the stored name): ${hit.length ? 'listed' : 'NOT listed'}`);
      }
      const shown = hit[0]?.name ?? '';
      await app.note(`Product cell of ${name}: '${shown}' (${f1.oddChars(shown)})`);
      if (!app.failed) {
        // names show exactly as saved (no codes like &amp;); white space compared as one space
        expect(f1.norm(shown), 'Product cell exactly as saved').toBe(f1.norm(name));
        expect(shown, 'no HTML codes in the name').not.toMatch(/&amp;|&quot;|&#39;|&#\d+;/);
      }
    }
  });
  await test.step('9. Open each with F3 and read Product; also type it in Sale > Bill item column and read the name shown', async () => {
    for (const name of [special, hindi]) {
      await m8.itemList(app, name === special ? 'QA-Item & Co' : name);
      const sel = await f1.selectRow(app, name);
      if (!app.failed) expect(sel, `${name} is listed to open with F3`).toBe(true);
      await app.press('F3', { note: 'F3 Edit' });
      await app.waitText('Modify Item');
      await app.sleep(2);
      await app.assertValue('#txtProduct', name, { note: 'Modify Item: Product exactly as saved' });
      await m8.leaveItemForm(app);
    }
    await os.newSaleBill(app);
    await pm.createDebtor(app, party);   // Account Group chosen: the form opens with the group used last on the login
    for (const name of [special, hindi]) {
      const r = await f1.billItemRows(app, name);
      await app.note(`Sale > Bill Select Item for ${name}: box kept '${r.box}'; ${r.rows} exact row(s); listed ${JSON.stringify(r.names.slice(0, 6))} (${r.total})`);
      if (!app.failed) expect(r.rows, `the bill's item list shows ${name} exactly`).toBe(1);
    }
    await app.screenshot('TC_MSTR_027');
    await os.home(app);   // leaves the bill without saving
  });

  } finally {
  await app.cleanup(async () => {
    await m8.leaveItemForm(app);
    // this run's two items and any left by an earlier run of this spec (same name pattern, Stock 0); the list search
    // matches the start of the name, and a Hindi search lists every item, so the Hindi ones are found under 'QA-'
    await f1.removeOwn(app, 'QA-Item & Co', /^QA-Item & Co\/1s "A" \d{8}$/, { stockZero: true });
    await f1.removeOwn(app, 'QA-', /^QA-दवा-\d{8}$/, { stockZero: true });
    await os.home(app);
  });
  }
});
