// TC_GARM_076: Discount % per variant in the qty window reduces that variant's amount
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:garment, sales, discount, calculation, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Discount parameter wise = Yes (Garment default)
//   - Manual steps: S/Black qty 2 rate 500 Disc % 10; M/Red qty 1 rate 600 Disc % 0 -> F10
//   - KB: scenarios/sales-invoice.md LIVE (qty window has Disc %); registry:setting:4339
// Expected:
//   - S/Black amount 900.00, M/Red 600.00, line amount 1500.00 (taxable base before GST)
// Destructive: yes
// spec-hash: 5a0d63ef0276fcf3
import { test, expect } from '../../lib/fixtures';

test('Discount % per variant in the qty window reduces that variant\'s amount → in QA Garment → S/Black amount 900.00, M/Red 600.00, line amount 1500.00 (taxable bas…', { tag: ['@TC_GARM_076', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_076', createsData: true });
  await app.useCompany('QA Garment', { preconds: ['Discount parameter wise = Yes'] });
  // Precondition: Discount parameter wise = Yes
  await app.ensureSetting('Discount parameter wise = Yes', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  // Disc % per variant in the qty window
  await app.assertSetting('Discount parameter wise = Yes', { note: 'Disc % per variant in the qty window' });
  // Rate/discount editable in the qty window
  await app.setSetting('Allow to modify Rate and Discount in Sale = Allow');
  // Sale > Bill > + (new bill)
  await app.openScreen('sale_bill');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // First Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Enter on the empty Barcode cell
  await app.press('Enter');
  await app.waitText('Select Item');
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.fill('input#searchItems', 'QA_Shirt', { insideModal: true });
  await app.sleep(2);
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell" and @col-id="Product" and normalize-space(.)="QA_Shirt"]');
  // Variant list
  await app.press('Enter', { note: 'Variant list' });
  await app.waitText('Show All Parameter');
  await app.sleep(2);
  // Variant Black
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Black"]]//div[@col-id="BarCode"]', { insideModal: true, note: 'Variant Black' });
  // Enter opens the qty window
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-qty-0:focus');
  await app.press('Control+a');
  await app.press('2');
  await app.sleep(0.5);
  await app.assertValue('#txt-qty-0', '2');
  await app.press('Enter');
  await app.sleep(2);
  // Variant Red
  await app.click('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="balanceQty"]][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Red"]]//div[@col-id="BarCode"]', { insideModal: true, note: 'Variant Red' });
  // Enter opens the qty window
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-qty-1:focus');
  await app.press('Control+a');
  await app.press('1');
  await app.sleep(0.5);
  await app.assertValue('#txt-qty-1', '1');
  await app.press('Enter');
  await app.sleep(2);
  // Close the variant list
  await app.press('Escape', { note: 'Close the variant list' });
  await app.sleep(1.5);
  // Disc % column in the qty window
  await app.assertVisible('xpath=(//ngb-modal-window)[1]//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="Disc %"]');
  // MRP cell
  await app.click('xpath=(//ngb-modal-window)[1]//div[@row-index="0"]//div[@col-id="mrp"]', { insideModal: true });
  // Enter moves to Sale Rate
  await app.press('Enter');
  await app.sleep(0.8);
  await app.assertVisible('#txt-saleRate-0:focus');
  await app.press('Control+a');
  await app.press('5');
  await app.press('0');
  await app.press('0');
  await app.sleep(0.5);
  await app.assertValue('#txt-saleRate-0', '500');
  // Next cell: Disc %
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a');
  await app.press('1');
  await app.press('0');
  // Disc % 10
  await app.press('Enter');
  await app.sleep(1.5);
  // MRP cell
  await app.click('xpath=(//ngb-modal-window)[1]//div[@row-index="1"]//div[@col-id="mrp"]', { insideModal: true });
  // Enter moves to Sale Rate
  await app.press('Enter');
  await app.sleep(0.8);
  await app.assertVisible('#txt-saleRate-1:focus');
  await app.press('Control+a');
  await app.press('6');
  await app.press('0');
  await app.press('0');
  await app.sleep(0.5);
  await app.assertValue('#txt-saleRate-1', '600');
  // Next cell: Disc %
  await app.press('Enter');
  await app.sleep(1);
  await app.press('Control+a');
  await app.press('0');
  // Disc % 0
  await app.press('Enter');
  await app.sleep(1.5);
  // S/Black amount 900.00 (1000 - 10%)
  await app.assertVisible('xpath=(//ngb-modal-window)[1]//div[@role="row"][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Black"]][.//div[@col-id="amount" and contains(.,"900.00")]]');
  // M/Red amount 600.00
  await app.assertVisible('xpath=(//ngb-modal-window)[1]//div[@role="row"][.//div[@col-id="paramPredefineConfigLinkid2text" and normalize-space()="Red"]][.//div[@col-id="amount" and contains(.,"600.00")]]');
  // F10 commits
  await app.press('F10');
  await app.sleep(2.5);
  // QA_Shirt line amount 1500.00
  await app.assertVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]][.//div[@col-id="DisplayAmount"][contains(.,"1,500.00") or contains(.,"1500.00")]]');
  await app.screenshot('TC_GARM_076');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.sleep(1);
    // Esc Close the bill without saving
    await app.clickText('Close', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
