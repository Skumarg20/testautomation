// TC_CSAL_063: Cursor wait on Additional Ledgers = No hides other charges in the sale bill
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, settings, charges, passed
// Preconditions:
//   - Settings: Cursor wait on Additional Ledgers in Billing = No
//   - KB: careportal:296616 (documented for purchase: No disables other charges); sale assumed same; careportal:296774#1 (sale bill)
//   - Answered from KB: careportal:296774 (Sale Bill) - with 'Cursor wait on Additional Ledgers in Billing' = No 'the cursor will not wait on the other charges option while creating the sale bill'.
//   - Setting: Sale bill Settings panel > Basic Setting > Cursor wait on Additional Ledgers in Billing = No (the steps set it, and always-steps put back Wait on Tab, as found)
//   - Data: party Cash Account, QA_Item_GST5 x1; the bill is saved (one cash bill per run)
// Expected:
//   - Tab and Save do not stop on other charges
// Destructive: yes
// spec-hash: 23b1f8f119d21c95
import { test, expect } from '../../lib/fixtures';

test('Cursor wait on Additional Ledgers = No hides other charges in the sale bill → in QA Billing General → pick QA_Item_GST5 → Tab and Save do not stop on other charges', { tag: ['@TC_CSAL_063', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_063', verifiedOn: '2026-11-20', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Cursor wait on Additional Ledgers in Billing = No'] });
  // Precondition: Cursor wait on Additional Ledgers in Billing = No
  await app.ensureSetting('Cursor wait on Additional Ledgers in Billing = No', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Sale bill Settings icon
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  await app.clickText('Basic Setting', { insideModal: true });
  await app.sleep(1);
  // Cursor wait on Additional Ledgers in Billing = No
  await app.select('#txtcursorwaitonadditionaledger', 'No');
  await app.sleep(1);
  // Close the panel (applies the setting)
  await app.press('Escape');
  await app.sleep(8);
  // Close
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Fresh bill after the setting change
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Cash party (no bill adjustment)
  await app.assertValue('[formcontrolname="ledgerName"]', 'Cash Account');
  await app.sleep(2);
  // Product cell (closes an auto-opened list)
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  // Open Select Item
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST5"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.press('Control+A', { target: '#txt-quantity-0' });
  await app.press('1', { target: '#txt-quantity-0' });
  await app.sleep(0.3);
  await app.assertValue('#txt-quantity-0', '1');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1.5);
  // leave the grid
  await app.press('Tab');
  await app.sleep(2);
  // Blank line after the item
  await app.click('xpath=(//div[@row-index="1"]//div[@col-id="itemLinkID"])[1]');
  await app.sleep(2);
  // Cursor on the blank item line
  await app.assertVisible('#txt-itemLinkID-1:focus');
  // Tab = finish the bill
  await app.press('Tab');
  await app.sleep(3);
  // No: cursor does NOT stop on the other charges (Additional Details)
  await app.assertNotVisible('#txt-ledgerLinkID-2:focus');
  // The bill is saved straight away (Print popup)
  await app.waitText('Select Format');
  await app.screenshot('TC_CSAL_063');
  // Close the Print popup
  await app.press('Escape');
  await app.sleep(3);
  // Close
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a new empty form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
    // New sale bill
    await app.press('Alt+n');
    await app.waitText('Invoice Value');
    await app.sleep(4);
    // Sale bill Settings icon
    await app.click('#aControlRoomSetting');
    await app.waitText('Sale Bill Setting');
    await app.sleep(1);
    await app.clickText('Basic Setting', { insideModal: true });
    await app.sleep(1);
    // Cursor wait on Additional Ledgers in Billing = Wait on Tab
    await app.select('#txtcursorwaitonadditionaledger', 'Wait on Tab');
    await app.sleep(1);
    // Close the panel (applies the setting)
    await app.press('Escape');
    await app.sleep(8);
    // Close
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a new empty form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
