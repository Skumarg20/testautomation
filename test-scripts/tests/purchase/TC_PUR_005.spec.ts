// TC_PUR_005: After entring Purchase Rate
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md PC-028 (Purchase checklist row 28)
//   - Group: Discount and scheme
//   - Needs: changes tenant settings, xdist group
//   - Data: QA_Supplier, QA_Item_GST5; the purchase bill is never saved
// Expected:
//   - Focus goes to Discount Cell if enabled from controll room
// spec-hash: ee598f1290cb70ec
import { test, expect } from '../../lib/fixtures';

test('After entring Purchase Rate → in QA Automobile → pick QA_Supplier → pick QA_Item_GST5 → Focus goes to Discount Cell if enabled from controll room', { tag: ['@TC_PUR_005', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_005', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Automobile');
  // Dashboard
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.waitText('Net Sale');
  await app.sleep(2);
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  // The supplier list opens first
  await app.waitText('Select Party');
  await app.sleep(2);
  // Close the supplier list
  await app.press('Escape');
  await app.sleep(2);
  // Cursor on the bill (entry) date
  await app.assertVisible('input[id^="txtbillDate"]:focus');
  // Current date shown (today, inside the current financial year)
  await app.assertValue('input[id^="txtbillDate"]', '{today}');
  // Enter on the bill date
  await app.press('Enter');
  // Focus goes to the party (supplier list opens)
  await app.waitText('Select Party');
  // Party search box in the list
  await app.assertVisible('xpath=//ngb-modal-window//input[@id="SearchBox"]');
  // Search QA_Supplier
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox"]', 'QA_Supplier', { insideModal: true });
  await app.sleep(2.5);
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // How would you like to create your purchase bill? -> Enter Manually
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Supplier');
  // Cursor on Invoice No.
  await app.assertVisible('input[id^="txtentryNo"]:focus');
  // Supplier invoice no.
  await app.fill('input[id^="txtentryNo"]', 'QA-NAV-1');
  await app.press('Enter');
  await app.sleep(1);
  // Invoice date: today
  await app.press('Enter');
  await app.sleep(1.5);
  // Cursor on the item cell
  await app.assertVisible('#txt-itemLinkID-0:focus');
  // On the item cell open the list
  await app.press('Space', { target: '#txt-itemLinkID-0' });
  // Item list opens
  await app.waitText('Select Item');
  await app.fill('input#searchItems', 'QA_Item_GST5', { insideModal: true });
  await app.sleep(3);
  // Select the item from the list
  await app.press('Enter', { target: 'input#searchItems', note: 'Select the item from the list' });
  await app.sleep(3);
  // Item loaded in line 1
  await app.assertVisible('xpath=//div[@row-index="0"]//div[contains(.,"QA_Item_GST5")]');
  // Cursor on Qty
  await app.assertVisible('#txt-quantity-0:focus');
  await app.press('Control+a', { target: '#txt-quantity-0' });
  // Qty 2
  await app.fill('#txt-quantity-0', '2', { insideModal: true });
  await app.assertValue('#txt-quantity-0', '2');
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1.5);
  // After the qty the cursor goes to Free (Free column on)
  await app.assertVisible('#txt-free-0:focus');
  await app.press('Enter', { target: '#txt-free-0' });
  await app.sleep(1.5);
  // Cursor on the purchase rate
  await app.assertVisible('#txt-salePurchaseRate-0:focus');
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1.5);
  // After the rate the cursor goes to Disc 1.% (discount column on)
  await app.assertVisible('#txt-discount1-0:focus');
  await app.screenshot('TC_PUR_NAV_disc');
  await app.cleanup(async () => {
    // Leave without saving
    await app.press('Escape');
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.click('role=button:Close', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.sleep(2);
    // A new purchase bill opens with the supplier list: close the list
    await app.press('Escape');
    await app.sleep(2);
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.waitText('Net Sale');
  });
});
