// TC_PUR_071: BillValueAmount typed differs from computed total
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, boundary, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase.md PU-07 (question)
// Expected:
//   - The typed Bill Value is not taken: the bill keeps the computed total (80.000) and saves without a warning (Purchase round off = None). With a purchase round-off mode on, the difference would be posted as a Round Off expense row.
// Destructive: yes
// spec-hash: ed8cef73ba05781b
import { test, expect } from '../../lib/fixtures';

test('BillValueAmount typed differs from computed total → in QA Computer Hardware → pick QA_Item_GST12 → save → The typed Bill Value is not taken: the bill keeps the computed total…', { tag: ['@TC_PUR_071', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_071', verifiedOn: '2026-11-20', createsData: true });
  await app.useCompany('QA Computer Hardware');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Shortcut Alt+P: new Purchase Bill
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Supplier QA_Supplier
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Enter manually (only when asked)
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(2);
  // Supplier invoice no.
  await app.fill('[formcontrolname="entryNo"]', 'QA71-{now}');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date: today
  await app.press('Enter');
  await app.sleep(2);
  // Store: Main Store
  await app.press('Enter', { target: 'input[id^="txtStore"]' });
  await app.sleep(2);
  // Cursor on the first Item cell
  await app.assertVisible('#txt-itemLinkID-0:focus');
  // Item list
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  await app.waitText('Total no of items');
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.waitText('QA_Item_GST12');
  await app.sleep(2);
  // Pick QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12' });
  await app.sleep(3);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 1
  await app.fill('#txt-quantity-0', '1', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '1');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  // Cursor in Free
  await app.assertVisible('#txt-free-0:focus');
  // Free 0
  await app.fill('#txt-free-0', '0', { insideModal: true });
  await app.assertValue('#txt-free-0', '0');
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  // Rate 80 (computed total 80.000)
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  // F10: cursor goes to Bill Value
  await app.press('F10');
  await app.sleep(3);
  // Cursor in the Bill Value box (80)
  await app.assertVisible('input[id^="txtbillValue"]:focus');
  await app.press('Control+a', { target: 'input[id^="txtbillValue"]' });
  // Type a different bill value: 70
  await app.fill('input[id^="txtbillValue"]', '70');
  await app.assertValue('input[id^="txtbillValue"]', '70');
  // Enter on Bill Value saves
  await app.press('Enter', { target: 'input[id^="txtbillValue"]' });
  await app.sleep(3);
  // No warning: Bill Adjustment opens
  await app.waitText('Bill Adjustment');
  await app.sleep(1);
  // Pending Amount 80.000 Cr: the computed total, not 70
  await app.assertVisible('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//*[contains(normalize-space(),"Pending Amount")]/following::*[contains(normalize-space(),"80.000 Cr")][1]');
  // Bill Value box is back to 80.000
  await app.assertValue('input[id^="txtbillValue"]', '80.000');
  await app.screenshot('TC_PUR_071_adj');
  // Bill Adjustment: Save
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//button[contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(3);
  // Amount to New Ref -> Proceed
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Proceed"]', { optional: true, insideModal: true });
  await app.sleep(3);
  // Bill Adjustment (New Ref): Save
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Bill Adjustment"]]//button[contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(4);
  // Saved: a new purchase bill opens
  await app.waitText('Select Party');
  await app.cleanup(async () => {
    // Esc: leave the bill (or close a popup/panel)
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Close the party list of a new empty bill, if one opened
    await app.press('Escape');
    await app.sleep(1.5);
    // Close button of the bill
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Second bill tab, if any
    await app.click('button[id^=btnEsc][title=Close] >> visible=true', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss -> Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    // On the dashboard
    await app.waitText('Net Sale');
  });
  // Side menu: Sale (folds Purchase)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Bill list
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Bill"]');
  await app.sleep(5);
  // The bill is listed (today)
  await app.waitText('QA71-{now}');
  // Saved amount 80.000 (typed 70 not taken)
  await app.assertVisible('xpath=//div[@role="row"][contains(.,"QA71-{now}")][contains(.,"80.000")]');
  await app.screenshot('TC_PUR_071');
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.sleep(3);
  });
});
