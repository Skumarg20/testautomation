// TC_COTH_159: Marg CSV Import via F11 in Invoice No. maps items by code or name and F2 creates a new item
// Source: Downloads/Ten Points Test Cases (2).xlsx, sheet "11-12-2026" (same rows as "Ten Points Test Cases.xlsx" of 11-Dec-2026, re-checked 14-Dec), reviewer columns: Review verdict "Review – usable";
//   the steps below are the reviewer's "Validated Manual Test Steps", one block per step. This spec is the source.
// Module: purchase   Priority: p1   Trade: all
// Preconditions (sheet):
//   1. Company QA Billing General (or QA Chemist)
//   2. Masters: supplier QA_Supplier_Reg; item QA_Item_GST12
//   3. A Marg CSV file with 2 lines: QA_Item_GST12 (known, with its code) and one item that does not exist
// Expected (sheet):
//   1. Known line maps to QA_Item_GST12
//   2. F2 opens Create Item pre-filled from the CSV and the new item is used on that line
//   3. Bill lines have the same quantities and rates as the CSV; the bill saves
// THE CSV FILE (precondition 3) is not in the repository and a Marg CSV is an encrypted supplier export
//   (TemplateBal.ImportInPurImpMethod decrypts it), so it cannot be written by hand. Put the supplier's file at
//   test-scripts/data/purchase/QA_marg.csv, or give its path in MARG_CSV, and its two lines in MARG_CSV_LINES as
//   "<qty>@<rate>;<qty>@<rate>" (known item first). Without the file the test is skipped with that message.
// Destructive: yes (creates one item and one purchase bill; the bill is deleted in clean-up, the item stays)
// Sources: test-scripts/lib/purchaseSteps.ts; careportal:308404 (the manual process); margsetup.md ImportMethod (Import Bill
//   window: Import From, File path, Show Un-Match, Mapping Base, Save); purchase/TC_CPUR_088 (F11 in Invoice No.)
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from '../../lib/fixtures';
import * as pur from '../../lib/purchaseSteps';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CSV = process.env.MARG_CSV || path.resolve(HERE, '../../data/purchase/QA_marg.csv');
// qty@rate of the two CSV lines (known item first), e.g. "10@100;5@50"
const LINES = (process.env.MARG_CSV_LINES || '').split(';').map((l) => l.trim()).filter(Boolean).map((l) => l.split('@'));
const importWin = '//ngb-modal-window[contains(.,"Import Bill")]';
const field = (label: string) => `xpath=(${importWin}//*[normalize-space(text())="${label}"]/following::*[self::select or self::input][1])[1]`;

test('Marg CSV import → QA Billing General → Purchase > Bill → Create → Entry Date → QA_Supplier_Reg → Invoice No. F11 → Import From: Marg CSV Import → File Path, Show Un-Match: all, Mapping Base: Product Code → Save → Enter on the known item → QA_Item_GST12 → F2 on the unknown item → Create Item pre-filled → F10 → bill lines = CSV qty and rate → F10 / End → bill saved', { tag: ['@TC_COTH_159', '@p1', '@purchase'] }, async ({ app }) => {
  test.skip(!fs.existsSync(CSV), `Precondition 3 of the case is missing: no Marg CSV file at ${CSV} (set MARG_CSV to the supplier's file with QA_Item_GST12 and one unknown item).`);
  app.meta({ id: 'TC_COTH_159', createsData: true });
  await app.useCompany('QA Billing General');
  // Step 1: Open Purchase > Bill and click 'Create'.  Step 2: enter the Entry Date (today)
  await pur.newPurchaseBill(app);
  // Step 3: Party Name: select QA_Supplier_Reg and press Enter
  await pur.pickParty(app, 'QA_Supplier_Reg');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier_Reg');
  // Step 4: in 'Invoice No.' press F11
  await app.click('input[id^="txtentryNo"]');
  await app.press('F11', { target: 'input[id^="txtentryNo"]' });
  await app.sleep(3);
  await app.waitText('Import Bill');
  // Step 5: Import From: select 'Marg CSV Import'
  await app.select(field('Import From'), 'Marg CSV Import', { insideModal: true, note: 'Import From: Marg CSV Import' });
  await app.sleep(1.5);
  // Step 6: File Path: choose the CSV; Show Un-Match: all items; Mapping Base: Product Code
  await app.page.locator(`xpath=${importWin}//input[@type="file"]`).first().setInputFiles(CSV);
  await app.note(`File Path: ${path.basename(CSV)}`);
  await app.select(field('Show Un-Match'), 'All', { insideModal: true, note: 'Show Un-Match: all items' });
  await app.select(field('Mapping Base'), 'Product Code', { insideModal: true, note: 'Mapping Base: Product Code' });
  await app.screenshot('TC_COTH_159_import');
  // Step 7: click 'Save'
  await app.click(`xpath=${importWin}//button[normalize-space()="Save"]`, { insideModal: true, note: 'Import Bill: Save' });
  await app.sleep(4);
  await app.screenshot('TC_COTH_159_mapping');
  // Step 8: on the known item press Enter, select QA_Item_GST12, press Enter
  await app.press('Enter', { note: 'Enter on the known item: opens Select Item' });
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(2);
  // Expected 1: the known line is mapped to QA_Item_GST12
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Item_GST12")]', { note: 'Known line mapped to QA_Item_GST12' });
  // Step 9: on the unknown item press F2; Create Item is pre-filled; F10 saves it
  await app.press('ArrowDown', { note: 'Next line: the unknown item' });
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(2);
  // Expected 2: Create Item is pre-filled from the CSV (the product name is not empty)
  await app.readValue('xpath=(//ngb-modal-window[contains(.,"Create Item")]//input[not(@type="hidden")][1])[1]', 'newItem', { note: 'Product name pre-filled from the CSV' });
  await app.assertNotVisible('xpath=(//ngb-modal-window[contains(.,"Create Item")]//input[not(@type="hidden")][1])[1][not(string-length(@value))][not(@ng-reflect-model)]', { optional: true, note: 'Product name is not empty' });
  await app.screenshot('TC_COTH_159_create_item');
  await app.press('F10', { note: 'F10: save the new item' });
  await app.sleep(4);
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"{ctx.newItem}")]', { note: 'The new item is used on the unknown line' });
  await app.press('F10', { optional: true, ifText: 'Proceed', note: 'Proceed with the mapped items' });
  await app.sleep(4);
  // Step 10 / Expected 3: the bill lines have the CSV's quantities and rates
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST12")]', { note: 'Line 1 is QA_Item_GST12' });
  await app.assertVisible('xpath=//div[@row-index="1"]//div[contains(.,"{ctx.newItem}")]', { note: 'Line 2 is the new item' });
  for (let i = 0; i < LINES.length; i++) {
    const [qty, rate] = LINES[i];
    await app.assertSame(`${await app.readValue(`xpath=(//div[@row-index="${i}"]//div[@col-id="quantity"])[1]`, `q${i}`)} = ${qty}`, undefined, { note: `Line ${i + 1} qty ${qty} (CSV)` });
    await app.assertSame(`${await app.readValue(`xpath=(//div[@row-index="${i}"]//div[@col-id="salePurchaseRate"])[1]`, `r${i}`)} = ${rate}`, undefined, { note: `Line ${i + 1} rate ${rate} (CSV)` });
  }
  await app.readValue('input[id^="txtentryNo"]', 'inv', { note: 'Invoice No. of the imported bill' });
  await app.screenshot('TC_COTH_159_lines');
  // Step 10: press F10 / End to save the bill
  await pur.savePurchaseBill(app);
  await app.assertText('Purchase Bill saved successfully!');
  await app.screenshot('TC_COTH_159');
  await app.cleanup(async () => {
    await pur.leaveBill(app);
    await pur.purchaseBillList(app);
    await pur.deleteListRow(app, '{ctx.inv}');
    await pur.home(app);
  });
});
