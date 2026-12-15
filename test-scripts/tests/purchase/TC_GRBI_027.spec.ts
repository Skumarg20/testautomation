// TC_GRBI_027: Packing column hidden on purchase and sale bills when Control Room Packing = No
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: trade:grocery, settings, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Control Room > Packing = No (then Yes)
//   - Manual steps: open Purchase > Bill -> Create and Sale > Bill -> Create
//   - KB: Purchase_Bill_1.0.0.xls#2 and Sale_Bill_1.0.0.xls#3 Conditions (Packing: No = invisible from all respective modules, Yes = visible)
// Expected:
//   - No: Packing column is not shown on either bill; Yes: shown and non-editable (autofilled from item)
// Destructive: yes
// spec-hash: 945df84fb2efeec8
import { test, expect } from '../../lib/fixtures';

test('Packing column hidden on purchase and sale bills when Control Room Packing = No → in QA GST Grocery → No: Packing column is not shown on either bill; Yes: shown and non-ed…', { tag: ['@TC_GRBI_027', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_027', createsData: false });
  await app.useCompany('QA GST Grocery', { preconds: ['Packing = No'] });
  // Precondition: Packing = No
  await app.ensureSetting('Packing = No', { optionalEnv: true });
  await app.setSetting('Packing Required? = No');
  await app.reload();
  await app.sleep(3);
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Supplier_Reg
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true, note: 'Pick QA_Supplier_Reg' });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(2);
  // Party QA_Supplier_Reg selected
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier_Reg');
  await app.sleep(1);
  // Purchase grid: Packing hidden
  await app.assertNotVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Packing"]');
  // Grid loaded (M.R.P column)
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="M.R.P"]');
  await app.screenshot('TC_GRBI_027_pur_False');
  // Leave the bill unsaved
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New Sale Bill
  await app.press('Alt+n');
  await app.sleep(4);
  // Close the party / unsaved-bill popup
  await app.press('Escape');
  await app.sleep(1.5);
  // Sale grid: Packing hidden
  await app.assertNotVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Packing"]');
  // Sale grid loaded
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Qty"]');
  await app.screenshot('TC_GRBI_027_sale_False');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.setSetting('Packing Required? = Yes');
  await app.reload();
  await app.sleep(3);
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Supplier_Reg
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier_Reg"]', { insideModal: true, note: 'Pick QA_Supplier_Reg' });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(2);
  // Party QA_Supplier_Reg selected
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier_Reg');
  await app.sleep(1);
  // Purchase grid: Packing shown
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Packing"]');
  // Grid loaded (M.R.P column)
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="M.R.P"]');
  await app.screenshot('TC_GRBI_027_pur_True');
  // Leave the bill unsaved
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  // New Sale Bill
  await app.press('Alt+n');
  await app.sleep(4);
  // Close the party / unsaved-bill popup
  await app.press('Escape');
  await app.sleep(1.5);
  // Sale grid: Packing shown
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Packing"]');
  // Sale grid loaded
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Qty"]');
  await app.screenshot('TC_GRBI_027_sale_True');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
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
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // On the dashboard
    await app.waitText('Net Sale');
  });
});
