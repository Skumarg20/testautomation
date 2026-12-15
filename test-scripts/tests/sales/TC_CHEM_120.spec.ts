// TC_CHEM_120: Pharma: Allow to modify Rate and Discount in Sale = Not Allow locks the rate cell
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:pharma, rates, settings, negative, unverified, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Allow to modify Rate and Discount in Sale = Not Allow (crawl value of Pharma)
//   - Manual steps: Sale > Bill -> item -> try to change rate and discount
//   - Open question: whether the cell is read-only or a message is shown. Re-check 2026-11-17: careportal:308723 describes the same-named user role power (Roles > Sale > Bill > Configure > 'Allow to Modify Rate and Discount in Sale' = Not Allow) to ban rate modification, not the Control Room setting 4373; user power 17 gates the rate/discount cell editors (registry hardcoded HV-007, template.sale.decimalformat.ts:511). The on-screen result is not described
// Expected:
//   - Rate and discount cannot be changed
// Destructive: yes
// spec-hash: 15e5ecf047ba1288
import { test, expect } from '../../lib/fixtures';

test('Pharma: Allow to modify Rate and Discount in Sale = Not Allow locks the rate ce… → in QA Pharma Distribution → set Allow to modify Rate and Discount in Sale =… → Rate and discount cannot be changed', { tag: ['@TC_CHEM_120', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_120', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Allow to modify Rate and Discount in Sale = Not Allow'] });
  // Precondition: Allow to modify Rate and Discount in Sale = Not Allow
  await app.ensureSetting('Allow to modify Rate and Discount in Sale = Not Allow', { optionalEnv: true });
  // Case setting (runner restores it)
  await app.setSetting('Allow to modify Rate and Discount in Sale = Not Allow');
  await app.openScreen('sale_bill');
  // New bill opens with the party list
  await app.waitText('Select Party', { note: 'New bill opens with the party list' });
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  await app.sleep(2);
  // Type QA_Item_GST12 (the item list opens and filters)
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('1');
  await app.press('2');
  await app.sleep(2);
  // Take QA_Item_GST12
  await app.press('Enter');
  await app.sleep(2.5);
  // Batch window: take the first batch
  await app.press('Enter', { note: 'Batch window: take the first batch' });
  await app.sleep(2);
  // Second Enter in case the batch window was still loading
  await app.press('Enter', { note: 'Second Enter in case the batch window was still loading' });
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+a');
  // Qty 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  // Try the Rate cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="salePurchaseRate"]');
  await app.sleep(1);
  await app.press('Control+a');
  await app.press('7');
  // Type 70
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1);
  // Try the Disc cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="discount1"]');
  await app.sleep(1);
  await app.press('Control+a');
  // Type 5
  await app.press('5');
  await app.press('Enter');
  await app.sleep(1.5);
  // If a change-discount popup shows, do not store
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Don\'t Store"]', { optional: true, insideModal: true });
  // Rate not changed to 70
  await app.assertNotVisible('xpath=//div[@row-index="0"]//div[@col-id="salePurchaseRate" and contains(.,"70.00")]');
  // Rate stays the billing rate 100.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="salePurchaseRate" and contains(.,"100.00")]');
  // Discount stays 0
  await app.assertNotVisible('xpath=//div[@row-index="0"]//div[@col-id="discount1" and contains(.,"5.00")]');
  // Amount 1 x 100
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"100.00")]');
  await app.screenshot('TC_CHEM_120');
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
});
