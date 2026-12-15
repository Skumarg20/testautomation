// TC_GRBI_162: 'Enter conversion factor at billing' = Yes allows editing the conversion in the bill row
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, trade:billing, multiunit, settings, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Enter conversion factor at billing (2327) = Yes (default T^^^^^T)
//   - Data: item PCS / BOX conversion 12
//   - Manual steps: Sale > Bill -> add item -> change conversion to 10 for this row -> 2 boxes
//   - KB: registry 2327; 16a-matrix-rows R6 (conversion ratios gated by CR 2327)
//   - Open question: does the changed conversion affect only the row or the item master? Re-check 2026-11-17: careportal:303144 describes 'Enter Conversion Factor at billing' differently: 'if the user want Unit-1 to be in decimal point, then the user needs to select this option to Y'. Confirm whether the setting makes the conversion editable at all; live Billing crawl = Yes (select#ddl607).
// Expected:
//   - Row quantity = 2 x 10 = 20 pieces; item master conversion stays 12
//   - With 2327 = No the conversion is not editable
// Destructive: yes
// spec-hash: fe64afe8e4820bd1
import { test, expect } from '../../lib/fixtures';

test('\'Enter conversion factor at billing\' = Yes allows editing the conversion in the… → in QA Grocery → Row quantity = 2 x 10 = 20 pieces; item master conversion stays 12', { tag: ['@TC_GRBI_162', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_162', createsData: true });
  await app.useCompany('QA Grocery', { preconds: ['Enter conversion factor at billing = Yes'] });
  // Precondition: Enter conversion factor at billing = Yes
  await app.ensureSetting('Enter conversion factor at billing = Yes', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.setSetting('Multi Unit Required In Sale = Yes');
  await app.setSetting('Enter conversion factor at billing = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Item list
  await app.press('Alt+I');
  await app.waitText('Total no of items');
  await app.sleep(2);
  // Create item
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // New multi unit item
  await app.fill('#txtProduct', 'QA_MU_0162_{now}');
  await app.readValue('#txtProduct', 'item');
  await app.click('#unit');
  // Unit 1 = BOX
  await app.fill('#unit', 'BOX');
  await app.sleep(1);
  await app.press('Enter');
  await app.click('#secUnit');
  // Unit 2 = PCS
  await app.fill('#secUnit', 'PCS');
  await app.sleep(1);
  await app.press('Enter');
  await app.click('#txtunitConversion');
  await app.press('Control+a');
  // Conversion 12
  await app.fill('#txtunitConversion', '12');
  await app.assertValue('#txtunitConversion', '12');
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
  // Q opens Select Agency with QA_Agency
  await app.press('Q', { note: 'Q opens Select Agency with QA_Agency' });
  await app.sleep(2);
  await app.waitText('Select Agency');
  await app.click('xpath=//ngb-modal-window//span[contains(@class,"ag-group-value")][normalize-space()="QA_Agency"]', { insideModal: true });
  await app.sleep(1);
  await app.fill('#txtmrp', '120');
  await app.fill('#txtratea', '100');
  // Save item
  await app.press('F10');
  await app.waitText('Do you want to add item Opening');
  // No opening stock
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="No"]', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await app.press('Escape');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // New sale bill
  await app.press('Alt+N');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // First product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  await app.sleep(1);
  // Typing opens Select Item
  await app.press('Q', { note: 'Typing opens Select Item' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', '{ctx.item}', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter');
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="{ctx.item}"]', { optional: true, insideModal: true });
  await app.sleep(2.5);
  // Conversion cell of the row (col-id guessed: contains 'onversion')
  await app.click('xpath=(//div[@row-index="0"]//div[contains(@col-id,"onversion")])[1]');
  await app.sleep(1);
  await app.press('Control+a');
  await app.press('1');
  // Conversion 10
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1.5);
  // BOX cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="unitToEnteredValue"])[1]');
  await app.press('Control+a');
  // 2 BOX
  await app.press('2');
  await app.press('Enter');
  await app.sleep(1.5);
  // PCS cell
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="unitFromEnteredValue"])[1]');
  await app.press('Control+a');
  // 0 PCS
  await app.press('0');
  await app.press('Enter');
  await app.sleep(2);
  await app.screenshot('TC_GRBI_162');
  // Row conversion edited to 10
  await app.assertVisible('xpath=(//div[@row-index="0"]//div[contains(@col-id,"onversion")])[1][contains(.,"10")]');
  // Row quantity 2 x 10 = 20 PCS
  await app.assertText('20');
  await app.cleanup(async () => {
    // Esc Close the bill
    await app.press('Escape');
    await app.sleep(1.5);
    // exit without saving? Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  // Item list
  await app.press('Alt+I');
  await app.waitText('Total no of items');
  await app.sleep(3);
  await app.assertText('{ctx.item}');
  // Open the item
  await app.dblclick('xpath=//div[@role="gridcell"][normalize-space()="{ctx.item}"]');
  await app.sleep(3);
  // Item master Conversion stays 12
  await app.assertValue('#txtunitConversion', '12');
  await app.press('Escape');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
});
