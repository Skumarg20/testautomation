// TC_SALE_152: Seelct exclusive
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-189 (Ajay row 189)
//   - Group: GST and tax
//   - Manual steps: select exclusive as calculation type->add taxable item
//   - Needs: changes tenant settings, xdist group
// Expected:
//   - invoice calculation should be as per exclusive
// Destructive: yes
// spec-hash: 32ce3b556eb5fc95
import { test, expect } from '../../lib/fixtures';

test('Seelct exclusive → in QA GST Billing General → set Calculation Type in Sale #1 = Exclusive → invoice calculation should be as per exclusive', { tag: ['@TC_SALE_152', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_152', createsData: false });
  await app.useCompany('QA GST Billing General');
  // Calculation Type in Sale = Exclusive
  await app.setSetting('Calculation Type in Sale #1 = Exclusive');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  // New Sale Bill
  await app.press('Alt+n');
  // Party list opens
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  await app.sleep(3);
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
  // List filtered
  await app.assertVisible('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id][normalize-space()="QA_Item_GST12"]');
  // Take QA_Item_GST12
  await app.press('Enter');
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.press('1', { target: '#txt-quantity-0' });
  await app.assertValue('#txt-quantity-0', '1');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  // Cursor on Rate
  await app.assertVisible('#txt-salePurchaseRate-0');
  await app.press('Control+A', { target: '#txt-salePurchaseRate-0' });
  await app.press('1', { target: '#txt-salePurchaseRate-0' });
  await app.press('1', { target: '#txt-salePurchaseRate-0' });
  await app.press('2', { target: '#txt-salePurchaseRate-0' });
  // Rate 112 typed
  await app.assertValue('#txt-salePurchaseRate-0', '112');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  // Cost/margin warning (when shown): Yes
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  // Next empty line
  await app.click('xpath=//div[@row-index="1"]//div[@col-id="itemLinkID"]', { optional: true });
  await app.sleep(1.5);
  // CGST 6.72
  await app.assertVisible('xpath=//div[normalize-space()="CGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="6.72"]');
  // SGST 6.72
  await app.assertVisible('xpath=//div[normalize-space()="SGST"]/following-sibling::div[1][normalize-space(translate(.," "," "))="6.72"]');
  // Exclusive: 112 + 13.44 = 125.44 (125.xx allowing round-off)
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Invoice Value")][contains(normalize-space(.),"125.")]');
  await app.screenshot('TC_SALE_152');
  await app.cleanup(async () => {
    // Close any open list
    await app.press('Escape', { optional: true });
    await app.sleep(1, { optional: true });
    // Esc Close the bill
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    // Exit without saving: Yes
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2, { optional: true });
    await app.press('Alt+H', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2, { optional: true });
  });
});
