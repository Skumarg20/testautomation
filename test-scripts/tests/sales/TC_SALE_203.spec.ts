// TC_SALE_203: Check User not able to sell item in Loss.(if warning disable)
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-030 (Sale checklist row 30)
//   - Group: Settings toggles
//   - Needs: changes tenant settings, xdist group
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
//   - Setting: Control Room > Loss Indication (Configure) > Net Loss and Margin Loss Indication Required? = Forcefully (Configure card, not reachable by set_setting; set by hand, default Indicate)
// Expected:
//   - Expected: with Loss Indication = Forcefully the user cannot accept a sale below cost; save is refused
// Destructive: yes
// spec-hash: e0306dccb90b4c6f
import { test, expect } from '../../lib/fixtures';

test('Check User not able to sell item in Loss.(if warning disable) → in QA Garment → open Sale Bill → save → Expected: with Loss Indication = Forcefully the user cannot accept a…', { tag: ['@TC_SALE_203', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_203', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask', 'Loss Indication > Net Loss and Margin Loss Indication Required? = Forcefully'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  // Precondition: Loss Indication > Net Loss and Margin Loss Indication Required? = Forcefully
  await app.ensureSetting('Loss Indication > Net Loss and Margin Loss Indication Required? = Forcefully', { optionalEnv: true });
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Open the item list
  await app.press('Enter', { note: 'Open the item list' });
  await app.waitText('Select Item');
  // Pick QA_Item_GST5 (sale rate 50)
  await app.click('xpath=//div[@role="gridcell" and normalize-space(.)="QA_Item_GST5"]', { insideModal: true, note: 'Pick QA_Item_GST5 (sale rate 50)' });
  // Quantity 3
  await app.press('3', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-free-0' });
  // Sale rate 1 (below cost)
  await app.fill('#txt-salePurchaseRate-0', '1');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  // Loss window shows Cost / Value / Loss Amt. / Net Loss
  await app.waitText('Net Loss');
  await app.assertText('Loss Amt.');
  // Forcefully: only Ok, no Yes/No to accept the loss
  await app.assertVisible('#btnOk');
  await app.assertNotVisible('#btnYes');
  await app.click('#btnOk', { insideModal: true });
  // Try to save the bill in loss
  await app.press('F10');
  // Save is refused
  await app.waitText('Item With Forced Loss');
  await app.assertText('QA_Item_GST5');
  // Still on the unsaved bill (3 x 1)
  await app.expectTotal('invoice_value=3');
  await app.screenshot('TC_SALE_203');
});
