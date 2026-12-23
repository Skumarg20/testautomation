// TC_PUR_027: Return with a challan: Party selected, "Pending Challans" opens, pick a challan, Save, "Pending Challan Item" window
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase-return-debit-note.md PRD-08 (KB careportal_enriched_v5.csv#263225cb. Out of scope for P1 unless a challan can be seeded)
//   - Group: J14a Purchase return (Purchase > Return)
//   - Setting: Control Room > Purchase Return Challan = Yes during the run (steps set it and put it back to No)
// Expected:
//   - Challan items load into the return
// Destructive: yes
// spec-hash: 8daa6e1b5c72d361
import { test, expect } from '../../lib/fixtures';
import * as pur from '../../lib/purchaseSteps';
import * as os from '../../lib/outstandingSteps';

test('Return with a challan: Party selected, "Pending Challans" opens, pick a challan… → in QA Computer Hardware → set Purchase Return Challan = Yes → save → Challan items load into the return', { tag: ['@TC_PUR_027', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_027', verifiedOn: '2026-11-20', createsData: true });
  await app.useCompany('QA Computer Hardware', { preconds: ['Purchase Return Challan = Yes during the run'] });
  // Precondition: Purchase Return Challan = Yes during the run
  await app.ensureSetting('Purchase Return Challan = Yes during the run', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(3);
  // Purchase > Return Challan (No in this company; put back at the end)
  await app.setSetting('Purchase Return Challan = Yes');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(4);
  // Side menu: Sale (folds Purchase)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Return Challan
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Return Challan"]');
  await app.sleep(5);
  // Create/F2
  await app.press('F2');
  await app.sleep(4);
  // Entry date: today
  await app.press('Enter');
  await app.sleep(2);
  // Enter manually (when asked)
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.waitText('Select Party');
  await app.sleep(1);
  // Supplier QA_Supplier
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(4);
  // Remember the return challan no.
  await app.readValue('[formcontrolname="entryNo"]', 'cno');
  // Store: Main Store
  await app.press('Enter', { target: 'input[formcontrolname="tmp_StoreName"]' });
  await app.waitText('Bill Details');
  await app.sleep(1);
  // Close Bill Details (challan not tied to a bill)
  await app.press('Escape');
  await app.sleep(1.5);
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
  // Rate 80
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.2);
  // Save the return challan
  await app.press('F10');
  await app.sleep(3);
  // Confirm Bill Value
  await app.press('Enter');
  await app.sleep(3);
  // Saved: a new challan opens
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
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(4);
  // Side menu: Sale (folds Purchase)
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]');
  await app.sleep(2);
  // Side menu: Purchase
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]');
  await app.sleep(2);
  // Purchase > Return
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Return"]');
  await app.sleep(5);
  // Create/F2
  await app.press('F2');
  await app.sleep(4);
  // Enter manually (when asked)
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.waitText('Select Party');
  await app.sleep(1);
  // Supplier QA_Supplier
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(4);
  // Expected: 'Pending Challans' opens for the party
  await app.waitText('Pending Challans of QA_Supplier');
  await app.sleep(1);
  // Tick this run's challan
  await app.click('xpath=//ngb-modal-window//div[@role="row"][contains(.,"{ctx.cno}")]//div[@col-id="0"]//span[contains(@class,"ag-selection-checkbox")]', { insideModal: true });
  await app.sleep(1);
  // Save
  await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Save")])[last()]', { insideModal: true });
  // 'Pending Challan Item' window
  await app.waitText('Pending Challan Item');
  await app.sleep(1);
  await app.screenshot('TC_PUR_027_items');
  // Save: load the items
  await app.click('xpath=(//ngb-modal-window//button[contains(normalize-space(),"Save")])[last()]', { insideModal: true });
  await app.sleep(3);
  // Item Discount % popup: Enter (0)
  await app.press('Enter');
  await app.sleep(2);
  // Challan item loaded into the return
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // Qty 1 from the challan
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1][contains(.,"1.000")]');
  await app.screenshot('TC_PUR_027');
  // Save the return (closes the challan)
  // live 19-Dec-2026 (run 1, fail_step_117): F10 + Enter never reached Bill Adjustment (focus stops at Bill Discount /
  // Bill Value). The shared pur.savePurchaseBill (live-proven in TC_CPUR_041/075/076/078) walks the save to Select Party.
  // run 2 (19-Dec-2026): still no save and no window. TC_PUR_020 found the cause: the return form offers a Dr. Note No.
  // that already exists and refuses the save with a short toast. Give this return its own number and log the messages.
  await app.fill('[formcontrolname="entryNo"]', `DN${Date.now().toString().slice(-7)}`, { note: 'Dr. Note No.: a new number for this run' });
  // live 19-Dec-2026 (TC_PUR_028 run 1, fail_step_176): with the bill's items loaded, leaving a changed Dr. Note No. asks
  // 'Change Dr. Note? Are you sure want to change Dr. Note.' (Yes / No): confirm Yes so the new number is kept.
  await app.press('Enter', { target: '[formcontrolname="entryNo"]', note: 'Leave the Dr. Note No.' });
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true, ifText: 'Change Dr. Note', note: "Change Dr. Note? -> Yes" });
  await app.sleep(1);
  await app.sleep(0.5);
  const toasts = os.watchToasts(app);
  await pur.savePurchaseBill(app);
  await app.note(`Return save messages: ${(await toasts()) || '(no toast)'}`);
  // Return saved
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
    // Put it back (as found)
    await app.setSetting('Purchase Return Challan = No');
    await app.assertSetting('Purchase Return Challan = No');
  });
});
