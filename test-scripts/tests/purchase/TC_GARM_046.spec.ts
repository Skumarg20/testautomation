// TC_GARM_046: Require Barcode Print in Purchase? = Yes offers barcode printing after saving a garment purchase
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p3
// Tags: trade:garment, purchase, barcode, settings, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Control Room > Barcode Management > 'Require Barcode Print in Purchase?' = Yes (live value was No; backup/restore)
//   - Manual steps: save a purchase of QA_Shirt variants
//   - Answered from KB: how-to 'Print Barcode of Purchase Bill' - set 'Require Barcode Print in Purchase ?' = Yes, then Purchase > Bill list -> select the bill (Enter) -> 'Selected Purchase Bill' -> DropDown next to Print -> 'Barcode' -> 'Barcode Printing' window -> Print -> 'Print Barcode' window with Print and Preview (careportal:308041)
//   - KB: spec barcode-generation-scanning.md (setting list); careportal:308041
// Expected:
//   - With Yes, the saved purchase bill offers 'Barcode' in the drop-down next to Print; it opens the 'Barcode Printing' window for the purchased variants, then 'Print Barcode' with Preview; close without printing
// Destructive: yes
// spec-hash: 9c1a38d073b8ae99
import { test, expect } from '../../lib/fixtures';
import * as vs from '../../lib/variantSteps';

// 18-Dec-2026: the 16-Dec conversion switched this off as 'one-way'; it is not (lib/controlRoom ONE_WAY lists only POS and
// Multi Unit; the reviewer's step 12 puts it back), so it runs; ensureSetting changes it and the fixture puts it back.
// The variant window part is rewritten from the live window (lib/variantSteps).

test('Require Barcode Print in Purchase? = Yes offers barcode printing after saving a… → in QA Garment → With Yes, the saved purchase bill offers \'Barcode\' in the drop-down n…', { tag: ['@TC_GARM_046', '@p3', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_046', createsData: true });
  await app.useCompany('QA Garment');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Precondition 6: CR 4159 'Require Barcode Print in Purchase?' = Yes. Live 18-Dec-2026 (run 1): no Control Room row
  // carries that label; the control is select#ddl4159 on row '145' (backend/config/cr_api_map.json, parent 506 like
  // CR 4174 = row '146' in TC_CPUR_128). ensureSetting changes it and the fixture puts the old value back (step 12).
  await app.ensureSetting('145 = Yes', { note: "Require Barcode Print in Purchase? (CR 4159, select#ddl4159) = Yes" });
  await app.openScreen('dashboard');
  await app.waitText('Net Sale');
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search QA_Supplier_Reg
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier_Reg', { insideModal: true });
  await app.sleep(2.5);
  // QA_Supplier_Reg
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Party selected
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier_Reg');
  // Supplier invoice no. (new each run)
  await app.fill('input[id^="txtentryNo"]', 'QA{now}');
  // Remember this run's invoice no.
  await app.readValue('input[id^="txtentryNo"]', 'inv');
  await app.press('Enter');
  await app.sleep(1.5);
  // Invoice date: today
  await app.press('Enter');
  await app.sleep(2);
  // Open the item list on line 1 (it may already be open)
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list on line 1 (it may already be open)' });
  await app.waitText('Select Item');
  await app.sleep(1);
  // Search QA_Shirt
  await app.fill('input#searchItems', 'QA_Shirt', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  // Variant window (live 18-Dec-2026: titled QA_Shirt, a grid - lib/variantSteps)
  await vs.waitVariantWindow(app, 'QA_Shirt');
  // Size S, Color Black, Qty 2, P.Rate 200, MRP 350; OK
  await vs.variantRows(app, [{ color: 'Black', size: 'S', qty: 2, rate: 200, mrp: 350 }]);
  await vs.variantOk(app);
  // Save
  await app.press('F10');
  await app.sleep(1.5);
  await app.press('F10');
  await app.sleep(1.5);
  await app.press('F10');
  await app.sleep(1.5);
  // Save
  await app.press('Enter');
  // Bill Adjustment popup (not always)
  await app.waitText('Bill Adjustment', { optional: true, timeoutMs: 8000 });
  // Save the bill adjustment (only when it came)
  await app.press('F10', { ifText: 'Bill Adjustment' });
  // Proceed (when asked)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Bill Details window (when shown): Save
  await app.click('xpath=//ngb-modal-window[contains(.,"Transport Detail")]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  // Save again (not needed once a new bill opened)
  // (no 3rd F10 when the bill is already saved: neither a new bill nor the Barcode Printing window may get it)
  if (!(await app.page.getByText(/Barcode Printing/).first().isVisible().catch(() => false))) {
    await app.press('F10', { unlessText: 'Select Party' });
  }
  // Saved. live 18-Dec-2026 (r2 screenshot fail_step_93): with Require Barcode Print in Purchase? = Yes the app opens
  // 'Barcode Printing' (QA_Shirt, the new barcode, Black / S) straight after the save, before the next new bill. Note it,
  // close it without printing, then go on with the reviewer's route (bill list -> Selected Purchase Bill -> Barcode).
  for (let i = 0; i < 60; i++) {
    const txt = await app.page.locator('body').innerText().catch(() => '');
    if (/Barcode Printing|Select Party/.test(txt)) break;
    await app.sleep(1);
  }
  if (await app.page.getByText('Barcode Printing').first().isVisible().catch(() => false)) {
    const rows = (await app.page.locator('ngb-modal-window').last().innerText().catch(() => '')).replace(/\s+/g, ' ');
    await app.note(`After save the app offered 'Barcode Printing' at once: ${rows.slice(0, 300)}`);
    await app.screenshot('TC_GARM_046_after_save');
    await app.press('Escape');
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
  } else {
    await app.waitText('Select Party');
  }
  // Close the party list of the new bill
  await app.press('Escape');
  await app.sleep(1.5);
  await app.closeForm({ optional: true });
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.press('Alt+H', { optional: true });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // Purchase > Bill (list)
  await app.openScreen('purchase_list');
  await app.waitText('Purchase Bill List');
  await app.sleep(3);
  // Focus the saved bill
  await app.click('xpath=(//div[@role="row"][.//div[@col-id="partyBillNo" and normalize-space(.)="{ctx.inv}"]])[1]//div[@col-id="tmp_LedgerName"]');
  await app.sleep(1);
  // Selected Purchase Bill
  await app.press('Enter');
  await app.sleep(3);
  // Drop-down next to Print
  await app.click('xpath=(//button[normalize-space()="Print"]/following-sibling::button[contains(@class,"dropdown-toggle")])[1]');
  await app.sleep(1);
  // Barcode offered
  await app.assertVisible('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//*[normalize-space()="Barcode"]');
  await app.click('xpath=//*[contains(@class,"dropdown-menu") and contains(@class,"show")]//*[normalize-space()="Barcode"]');
  await app.waitText('Barcode Printing');
  // S/Black qty 2 listed
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"Black")]');
  // Opens 'Print Barcode' (not a printer)
  await app.clickText('Print', { insideModal: true });
  await app.waitText('Print Barcode');
  await app.assertText('Preview');
  // Close without printing
  await app.press('Escape');
  await app.screenshot('TC_GARM_046');
  await app.cleanup(async () => {
    // Esc: close any open window
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close the bill without saving
    await app.closeForm({ optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close the party list of a new blank form
    await app.press('Escape');
    await app.sleep(1.5);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
  });
});
