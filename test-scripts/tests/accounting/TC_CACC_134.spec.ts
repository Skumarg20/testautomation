// TC_CACC_134: Bill-time payment above the bill amount shows 'Please Enter less then Bill amount'
// Source YAML: test-cases/trades/common_accounts_gst_reports.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: trade:all, accounting, sales, negative, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Settings: Control Room > Mode of Payment required in Sale = Yes (crawl: Yes)
//   - Manual steps: sale bill of 500 -> Mode Of Payment -> Cash Account 600
//   - KB: global.ts AlertMsg.BilAmountPayment, modeofpayment.component.ts:527 (via e2e_scripts outstanding-advance.md)
// Expected:
//   - Message 'Please Enter less then Bill amount'; not saved
// Destructive: yes
// spec-hash: 4a5492ad64d65862
import { test, expect } from '../../lib/fixtures';

test('Bill-time payment above the bill amount shows \'Please Enter less then Bill amou… → in QA Billing General → Message \'Please Enter less then Bill amount\'; not saved', { tag: ['@TC_CACC_134', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_134', createsData: true });
  await app.useCompany('QA Billing General', { preconds: ['Mode of Payment required in Sale = Yes'] });
  // Precondition: Mode of Payment required in Sale = Yes
  await app.ensureSetting('Mode of Payment required in Sale = Yes', { optionalEnv: true });
  // MOP window on save
  await app.setSetting('Mode of Payment required in Sale = Yes');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill (Cash Account)
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Product cell opens Select Item
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]', { note: 'Product cell opens Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.clickText('QA_Item_GST12', { insideModal: true });
  await app.press('Enter');
  // Qty 3 x 100 = 300
  await app.press('3', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1.5);
  // Bill Amount 300.00
  await app.assertVisible('xpath=//div[contains(@class,"bill-value-text")][contains(.,"300.00")]');
  // Leave the grid
  await app.clickText('Bill No.');
  // Save (first F10 stops on Mobile No.)
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  // Cash Account amount
  await app.click('xpath=//ngb-modal-window//div[@row-index="0"]//div[@col-id="amount"]', { insideModal: true });
  // Cash 400 > bill 300
  await app.fill('#txt-amount-0', '400', { insideModal: true });
  await app.press('Enter', { target: '#txt-amount-0' });
  await app.sleep(1);
  // SAVE (if the message did not show on Enter)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { optional: true, insideModal: true });
  await app.waitText('Please Enter less then Bill amount');
  // Bill not saved
  await app.assertNoText('Sale Bill Saved Successfully');
  // Mode Of Payment window stays open
  await app.assertVisible('#txt-amount-0');
  await app.screenshot('TC_CACC_134');
  await app.cleanup(async () => {
    // Close Mode Of Payment
    await app.press('Escape');
    await app.sleep(1.5);
    // Close the unsaved bill
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a new empty form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
    // Restore
    await app.setSetting('Mode of Payment required in Sale = No');
  });
});
