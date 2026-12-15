// TC_PUR_072: Qty 0 / negative / fractional / 13-digit maxlength
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, boundary, unverified, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/purchase.md PU-08 (D7)
// Expected:
//   - UNVERIFIED (sale analog saw no row added; D7)
// Destructive: yes
// spec-hash: 5cf938a5781461e2
import { test, expect } from '../../lib/fixtures';

test('Qty 0 / negative / fractional / 13-digit maxlength → in QA GST Computer Hardware → pick QA_Supplier → pick QA_Item_GST12 → UNVERIFIED (sale analog saw no row added; D7)', { tag: ['@TC_PUR_072', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_072', createsData: false });
  await app.useCompany('QA GST Computer Hardware');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(1.5);
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Party QA_Supplier selected
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Invoice No.
  await app.fill('input[id^="txtentryNo"]', 'QA-072-{now}');
  await app.press('Enter');
  await app.sleep(1.5);
  // Enter on Invoice Date (today)
  await app.press('Enter');
  await app.sleep(2);
  // Open the item list on line 1
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, note: 'Open the item list on line 1' });
  await app.waitText('Select Item');
  // Search QA_Item_GST12
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(3);
  await app.press('Enter', { target: 'input#searchItems' });
  await app.sleep(3);
  // Line 1 is QA_Item_GST12
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST12")]');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 0
  await app.fill('#txt-quantity-0', '0', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  // Warning toast
  await app.waitText('Quantity should be greater than 0');
  await app.sleep(1.5);
  // Still on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty -2
  await app.fill('#txt-quantity-0', '-2', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  // Warning toast
  await app.waitText('Quantity should be greater than 0');
  await app.sleep(1.5);
  // Still on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 0.5
  await app.fill('#txt-quantity-0', '0.5', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  // Warning toast
  await app.waitText('Quantity should be greater than 0');
  await app.sleep(1.5);
  // Still on Qty
  await app.assertVisible('#txt-quantity-0');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 2.5 (record)
  await app.fill('#txt-quantity-0', '2.5', { insideModal: true });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  await app.screenshot('TC_PUR_072_decimal');
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { optional: true });
  await app.sleep(1);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // 14 digits
  await app.fill('#txt-quantity-0', '12345678901234', { insideModal: true });
  // At most 13 digits kept
  await app.assertNotVisible('xpath=//input[@id="txt-quantity-0" and string-length(@value)>13]');
  await app.screenshot('TC_PUR_072_len');
  await app.cleanup(async () => {
    // Esc: close the open form/popup
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Esc: close the open form/popup
    await app.press('Escape');
    await app.sleep(1.5);
    // Exit without saving: Yes
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
    await app.sleep(2);
  });
});
