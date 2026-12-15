// TC_GRBI_058: Sale rate above M.R.P only warns when CR 4124 = 3 (Alert)
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:grocery, trade:billing, mrp, settings, unverified, passed
// Preconditions:
//   - Settings: CR 4124 = 3 (Alert)
//   - Data: item M.R.P 50.00
//   - Manual steps: Sale > Bill -> item -> Qty 1 -> Rate 55 -> Enter -> save
//   - KB: CFG-19 (template.sale.decimalformat.ts:222,319); lookup 1245/3 'Alert'
//   - Open question: alert text. Re-check 2026-11-17: careportal:301339 covers only Yes (allow) / not allowed; no source for the Alert value (lookup 1245/3) or its text.
//   - Setting: Control Room 'Billing rate greater then M.R.P on sale' (CR 4124; in this company its row label shows only '318') = Alert; the steps set it and put it back to No (as found)
//   - Data used: QA_Item_GST12 (M.R.P 120), rate 125 instead of M.R.P 50 / rate 55; cash bill, saved (one bill per run)
// Expected:
//   - An alert is shown, then Rate 55 is kept and the bill saves (Amount 55.00)
// Destructive: yes
// spec-hash: 62e4a08a81359a3b
import { test, expect } from '../../lib/fixtures';

test('Sale rate above M.R.P only warns when CR 4124 = 3 (Alert) → in QA Billing General → set 318 = Alert → save → set 318 = No → An alert is shown, then Rate 55 is kept and the bill saves (Amount 55…', { tag: ['@TC_GRBI_058', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_058', verifiedOn: '2026-11-20', createsData: true });
  await app.useCompany('QA Billing General', { preconds: ['CR 4124 = 3', 'in this company its row label shows only \'318\') = Alert'] });
  // Precondition: CR 4124 = 3
  await app.ensureSetting('CR 4124 = 3', { optionalEnv: true });
  // Precondition: in this company its row label shows only '318') = Alert
  await app.ensureSetting('in this company its row label shows only \'318\') = Alert', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // Control Room 'Billing rate greater then M.R.P on sale' (CR 4124; its row shows only '318' as label) = Alert
  await app.setSetting('318 = Alert');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill (Cash Account)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  await app.readValue('[formcontrolname="entryNo"]', 'b');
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
  await app.press('Control+A', { target: '#txt-salePurchaseRate-0' });
  await app.press('1', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.press('2', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.press('5', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(0.3);
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  // Alert: rate 125 above M.R.P 120
  await app.waitText('As Per M.R.P Allowed Upto');
  await app.assertText('Allowed Upto :120');
  await app.screenshot('TC_GRBI_058');
  // Yes: keep the rate
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(2.5);
  // Rate 125 kept
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="salePurchaseRate" and contains(.,"125.00")]');
  await app.press('Enter', { target: '#txt-discount1-0' });
  await app.sleep(1.5);
  // Invoice Value 125.00
  await app.assertVisible('xpath=//*[contains(normalize-space(),"Invoice Value")][contains(normalize-space(),"125.00")]');
  await app.sleep(3);
  // Save (first click leaves the grid)
  await app.click('xpath=//button[contains(normalize-space(),"F10") and contains(normalize-space(),"Save")]', { insideModal: true });
  await app.sleep(4);
  // Save again (only if the bill is still open)
  await app.click('xpath=//button[contains(normalize-space(),"F10") and contains(normalize-space(),"Save")]', { optional: true, insideModal: true });
  await app.sleep(3);
  // Bill saved (Print popup)
  await app.waitText('Select Format');
  await app.press('Escape');
  await app.sleep(3);
  // Close
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.press('Alt+M');
  await app.sleep(7);
  // Saved bill listed with 125.00
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="{ctx.b}"]][contains(.,"125.00")]');
  await app.cleanup(async () => {
    // Close
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a new empty form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
    // Put CR 4124 back to No (as found)
    await app.setSetting('318 = No');
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a new empty form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
