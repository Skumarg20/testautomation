// TC_GRBI_382: Mixed free 1.5 - only the 0.5 fraction is valued
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, trade:billing, schemes, calculation, unverified, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Net Scheme = Yes; netschemeFormula = 1
//   - Data: Lux Soap rate 40.00, scheme 10+1
//   - Manual steps: Sale bill -> qty 15 (free 1.5) -> Yes
//   - Open question: confirm freecal gives 1.5 for qty 15 on a 10+1 scheme. Re-check 2026-11-17: Net Scheme v1.0/v1.1 docx#1.4: for 10+1, All Scheme qty 4 -> 0.40, qty 11 -> 1; Whole Scheme qty 11 -> 1.10; Net Scheme works only when the item Unit in Decimal = No; qty 15 is not given and the result depends on All vs Whole Scheme.
//   - KB: transaction-flow.md 7ac 4 / item-master-flow.md 20z ('the integer part of free is free stock; the fraction is a scheme discount')
// Expected:
//   - 1 piece free in stock terms; scheme value = 0.5 x 40.00 = 20.00; amount = 600.00 - 20.00 = 580.00
// Destructive: yes
// spec-hash: d72d340c4d792d57
import { test, expect } from '../../lib/fixtures';

test('Mixed free 1.5 - only the 0.5 fraction is valued → in QA Grocery → pick QA_Itm_382_ → save → 1 piece free in stock terms; scheme value = 0.5 x 40.00 = 20.00; amou…', { tag: ['@TC_GRBI_382', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_382', createsData: true });
  await app.useCompany('QA Grocery', { preconds: ['Net Scheme = Yes', 'netschemeFormula = 1'] });
  // Precondition: Net Scheme = Yes
  await app.ensureSetting('Net Scheme = Yes', { optionalEnv: true });
  // Precondition: netschemeFormula = 1
  await app.ensureSetting('netschemeFormula = 1', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Item list
  await app.press('Alt+I');
  await app.waitText('Total no of items');
  await app.sleep(2);
  // Create item
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Unique QA_ item for this case
  await app.fill('#txtProduct', 'QA_Itm_382_{now}');
  await app.readValue('#txtProduct', 'item');
  await app.click('#unit');
  await app.fill('#unit', 'PCS');
  await app.sleep(1);
  await app.press('Enter');
  await app.click('#hsn');
  await app.fill('#hsn', '12345678');
  await app.sleep(2);
  await app.press('Enter');
  await app.click('#taxxCategory');
  await app.press('Space');
  await app.sleep(1.5);
  // First tax category
  await app.press('Enter');
  await app.click('#txtcompName');
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('A');
  await app.sleep(2);
  await app.waitText('Select Agency');
  // Pick QA_Agency
  await app.click('xpath=//ngb-modal-window//span[contains(@class,"ag-group-value")][normalize-space()="QA_Agency"]', { insideModal: true, note: 'Pick QA_Agency' });
  await app.sleep(1);
  await app.assertValue('#txtcompName', 'QA_Agency');
  // M.R.P 40
  await app.fill('#txtmrp', '40');
  // Sale Rate 40
  await app.fill('#txtratea', '40');
  // Free/Scheme: deal 10
  await app.fill('#txtFree', '10');
  // + 1 free
  await app.fill('#txtScheme', '1');
  // Save item
  await app.press('F10');
  await app.waitText('Do you want to add item Opening');
  // No opening stock
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="No"]', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  // Leave the next blank Create Item form
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Sale Bill Setting (Settings icon)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Basic Setting', { insideModal: true });
  // Net Scheme = Yes
  await app.select('#txtnetScheme', 'Yes');
  await app.sleep(2);
  await app.assertValue('#txtnetScheme', 'Yes');
  await app.clickText('Advance Setting', { insideModal: true });
  // Free Quantity Required in Sale = Yes
  await app.select('#freeQtyConditionOnSale', 'Yes');
  await app.sleep(2);
  await app.assertValue('#freeQtyConditionOnSale', 'Yes');
  // Close the settings panel (applies)
  await app.press('Escape');
  await app.sleep(3);
  // Esc Close the empty bill
  await app.press('Escape');
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Fresh sale bill (uses the new settings)
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Type the case item
  await app.fill('#txt-itemLinkID-0', '{ctx.item}');
  await app.sleep(2.5);
  // Take the item
  await app.press('Enter');
  await app.sleep(2);
  // M.R.P cell (no stock lot yet)
  await app.assertVisible('#txt-batchLinkID-0:focus', { note: 'M.R.P cell (no stock lot yet)' });
  await app.press('Control+a');
  await app.press('4');
  await app.press('0');
  await app.sleep(0.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-unitToEnteredValue-0:focus');
  await app.press('Control+a');
  await app.press('1');
  await app.press('5');
  await app.sleep(0.5);
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(2);
  // Through Free (auto scheme)
  await app.press('Enter');
  await app.sleep(2);
  // Fractional free asks 'Net Scheme Allowed ?'
  await app.waitText('Net Scheme Allowed');
  // Answer Yes
  await app.click('xpath=//ngb-modal-window//button[normalize-space(.)="Yes"]', { insideModal: true });
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Free 1.5
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="free" and contains(.,"1.5")]');
  // Scheme value 0.5 x 40 = 20.00
  await app.assertVisible('xpath=//*[normalize-space(text())="Scheme."]/following::*[contains(normalize-space(.),"20.00")][1]');
  // 600 - 20 = 580.00
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"580.00")]');
  await app.screenshot('TC_GRBI_382');
  // Close the bill without saving
  await app.press('Escape');
  await app.sleep(1.5);
  // exit without saving? Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
    // Clean-up: close a popup or the bill
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1);
    // New sale bill
    await app.press('Alt+N');
    await app.waitText('Invoice Value');
    await app.sleep(4);
    // Sale Bill Setting (Settings icon)
    await app.click('#aControlRoomSetting');
    await app.waitText('Sale Bill Setting');
    await app.sleep(1);
    await app.clickText('Basic Setting', { insideModal: true });
    // Net Scheme = No
    await app.select('#txtnetScheme', 'No');
    await app.sleep(2);
    await app.assertValue('#txtnetScheme', 'No');
    await app.clickText('Advance Setting', { insideModal: true });
    // Free Quantity Required in Sale = No
    await app.select('#freeQtyConditionOnSale', 'No');
    await app.sleep(2);
    await app.assertValue('#freeQtyConditionOnSale', 'No');
    // Close the settings panel (applies)
    await app.press('Escape');
    await app.sleep(3);
    // Esc Close the empty bill
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
