// TC_CSAL_161: Last Deal in Sale = No disables Alt+D last deal window
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, settings, keyboard, passed
// Preconditions:
//   - Settings: Sale Bill > Settings > Last Deal in Sale = No
//   - Manual steps: item row -> Alt+D
//   - KB: careportal:296778; sales-purchase/02 2.6 (229 lastDealInSale, Alt+D)
//   - Setting: Sale Bill Setting > Last deal in Sale (#lastDealInSale), ItemWise as found; the steps set No and put ItemWise back
// Expected:
//   - Last deal in Sale = ItemWise: Alt+D on the item row switches Show Last Deal (toast 'Show Last Deal Enabled/Disabled', last-deal grid of the item above the bill)
//   - Last deal in Sale = No: Alt+D does nothing (no toast, no last-deal grid)
// Destructive: yes
// spec-hash: cbb0f932f6a02ae5
import { test, expect } from '../../lib/fixtures';

test('Last Deal in Sale = No disables Alt+D last deal window → in QA Billing General → pick QA_Item_GST12 → Last deal in Sale = ItemWise: Alt+D on the item row switches Show Las…', { tag: ['@TC_CSAL_161', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_161', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Last Deal in Sale = No'] });
  // Precondition: Last Deal in Sale = No
  await app.ensureSetting('Last Deal in Sale = No', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Sale Bill Setting
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  // Last deal in Sale = ItemWise
  await app.select('#lastDealInSale', 'ItemWise');
  await app.sleep(1);
  // Close the panel
  await app.press('Escape');
  await app.sleep(3);
  await app.sleep(2);
  // Product cell (closes an auto-opened list)
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  // Open Select Item
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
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
  // Item row
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  // let earlier toasts go
  await app.sleep(8);
  // Last deal (Alt+D)
  await app.press('Alt+d');
  await app.sleep(1.5);
  // ItemWise: Alt+D switches Show Last Deal (toast Enabled/Disabled)
  await app.assertVisible('xpath=//*[contains(normalize-space(text()),"Show Last Deal")]');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Sale Bill Setting
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.sleep(1);
  // Last deal in Sale = No
  await app.select('#lastDealInSale', 'No');
  await app.sleep(1);
  // Close the panel
  await app.press('Escape');
  await app.sleep(3);
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.sleep(2);
  // Product cell (closes an auto-opened list)
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  // Open Select Item
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(1.5);
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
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
  // Item row
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]');
  // let earlier toasts go
  await app.sleep(8);
  // Last deal (Alt+D)
  await app.press('Alt+d');
  await app.sleep(1.5);
  // No: Alt+D does nothing
  await app.assertNotVisible('xpath=//*[contains(normalize-space(text()),"Show Last Deal")]');
  // No last deal grid
  await app.assertNotVisible('xpath=//div[@role="columnheader"]//*[normalize-space(text())="S.Rate"]');
  await app.screenshot('TC_CSAL_161');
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
    // Sale Bill Setting
    await app.click('#aControlRoomSetting');
    await app.waitText('Sale Bill Setting');
    await app.sleep(1);
    // Last deal in Sale = ItemWise
    await app.select('#lastDealInSale', 'ItemWise');
    await app.sleep(1);
    // Close the panel
    await app.press('Escape');
    await app.sleep(3);
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a new empty form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
