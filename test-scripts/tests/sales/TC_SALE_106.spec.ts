// TC_SALE_106: net scheme -not allowed
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-211 (Ajay row 211)
//   - Group: Discount and scheme
//   - Manual steps: disable net scheme->apply lot rate by scheme
//   - Needs: changes tenant settings, xdist group
//   - Settings: Net Scheme = No (Control Room, as found; asserted); Sale Bill Setting > Advance Setting: Lot Rate Calculation = F7 Key (as found), Free Quantity Required in Sale = Yes (set, back to No)
// Expected:
//   - With Net Scheme = No, a lot-rate scheme 10+1 on 10 x 100 keeps the line amount 1,000.00 (L) and the scheme value still shows at the bottom: Discount Info > Scheme. 90.91, Total Disc. 90.91, Invoice Value 909.09
// Destructive: yes
// spec-hash: c1c07f02882a7a7e
import { test, expect } from '../../lib/fixtures';

test('net scheme -not allowed → in QA Automobile → set Net Scheme = No → pick QA_Party_Debtor → pick QA_Item_GST12 → With Net Scheme = No, a lot-rate scheme 10+1 on 10 x 100 keeps the li…', { tag: ['@TC_SALE_106', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_106', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Automobile', { preconds: ['Net Scheme = No', 'Advance Setting: Lot Rate Calculation = F7 Key', 'Free Quantity Required in Sale = Yes'] });
  // Precondition: Net Scheme = No
  await app.ensureSetting('Net Scheme = No', { optionalEnv: true });
  // Precondition: Advance Setting: Lot Rate Calculation = F7 Key
  await app.ensureSetting('Advance Setting: Lot Rate Calculation = F7 Key', { optionalEnv: true });
  // Precondition: Free Quantity Required in Sale = Yes
  await app.ensureSetting('Free Quantity Required in Sale = Yes', { optionalEnv: true });
  // Net Scheme is off (precondition)
  await app.ensureSetting('Net Scheme = No');
  // Shortcut Alt+N: new Sale Bill
  await app.press('Alt+n');
  // Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)
  await app.sleep(4, { note: 'Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)' });
  // Closes the opening popups; the bill has a Party field
  await app.expectField('party');
  // Open the party list
  await app.click('[formcontrolname="ledgerName"]', { note: 'Open the party list' });
  await app.waitText('Select Party');
  // Pick QA_Party_Debtor
  await app.clickText('QA_Party_Debtor', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  // Cursor moves to the first Product cell (the item list may open by itself)
  await app.sleep(3);
  // Open Sale Bill Setting (Settings icon on the bill)
  await app.click('#aControlRoomSetting');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Advance Setting', { insideModal: true });
  // Free Quantity Required in Sale = Yes
  await app.select('#freeQtyConditionOnSale', 'Yes');
  await app.sleep(2);
  await app.assertValue('#freeQtyConditionOnSale', 'Yes');
  await app.clickText('Advance Setting', { insideModal: true });
  // Lot Rate Calculation = F7 Key
  await app.select('#lotRateCalculation', 'F7 Key');
  await app.sleep(2);
  await app.assertValue('#lotRateCalculation', 'F7 Key');
  // Close the settings panel
  await app.click('button.itemcontrolClose >> visible=true');
  await app.sleep(2);
  // Leave the bill without saving
  await app.press('Alt+H');
  await app.waitText('Transaction data will be loss');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  // Shortcut Alt+N: new Sale Bill
  await app.press('Alt+n');
  // Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)
  await app.sleep(4, { note: 'Let the new bill finish loading (it opens Set Transaction Preferences and/or Select Party)' });
  // Closes the opening popups; the bill has a Party field
  await app.expectField('party');
  // Open the party list
  await app.click('[formcontrolname="ledgerName"]', { note: 'Open the party list' });
  await app.waitText('Select Party');
  // Pick QA_Party_Debtor
  await app.clickText('QA_Party_Debtor', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  // Cursor moves to the first Product cell (the item list may open by itself)
  await app.sleep(3);
  // Type QA_Item_GST12 (the item list opens and filters as you type)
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
  // Click QA_Item_GST12 in the item list
  await app.clickText('QA_Item_GST12', { insideModal: true });
  // Pick QA_Item_GST12
  await app.press('Enter', { note: 'Pick QA_Item_GST12' });
  // QA_Item_GST12 is on line 1
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // Cursor in the Qty cell
  await app.assertVisible('#txt-quantity-0');
  await app.sleep(1);
  await app.press('Control+a');
  await app.press('1');
  await app.press('0');
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-free-0:focus');
  await app.press('Enter');
  await app.sleep(1.5);
  await app.assertVisible('#txt-salePurchaseRate-0:focus');
  // Let the rate cell settle (last-deal rates load)
  await app.sleep(5);
  // F7 in the Rate cell: Lot Rate window
  await app.press('F7');
  // Lot Rate window is open
  await app.assertVisible('#LOTRateinput1');
  await app.sleep(1);
  // Scheme Type = Scheme
  await app.select('#LOTRateinput', 'Scheme');
  // Qty
  await app.click('#LOTRateinput1', { insideModal: true });
  await app.press('Control+a');
  // Deal 10
  await app.press('1');
  await app.sleep(0.5);
  await app.press('0');
  await app.sleep(0.5);
  await app.press('Enter');
  await app.sleep(1);
  // Free
  await app.assertVisible('#LOTRateinput2:focus');
  await app.press('Control+a');
  // + 1 free
  await app.press('1');
  await app.sleep(0.5);
  // Apply the lot rate
  await app.press('Enter');
  await app.sleep(2.5);
  await app.assertNotVisible('#LOTRateinput1');
  await app.press('Enter');
  await app.sleep(1.5);
  await app.press('Enter');
  await app.sleep(2);
  // Line done
  await app.assertVisible('#txt-itemLinkID-1');
  // Amount 10 x 100 (marked L = lot rate)
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"1,000.00")]');
  // With Net Scheme = No the lot-rate scheme value still shows at the bottom (Discount Info > Scheme.): 1000 x 1/11 = 90.91
  await app.assertVisible('xpath=//*[normalize-space(text())="Scheme."]/following::*[contains(normalize-space(.),"90.91")][1]');
  await app.assertVisible('xpath=//*[contains(normalize-space(.),"Total Disc.") and contains(normalize-space(.),"90.91")]');
  // Invoice Value 1000 - 90.91 = 909.09
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"909.09")]');
  await app.cleanup(async () => {
    await app.screenshot('TC_SALE_106_8808');
    // Open Sale Bill Setting (Settings icon on the bill)
    await app.click('#aControlRoomSetting');
    await app.waitText('Sale Bill Setting');
    await app.clickText('Advance Setting', { insideModal: true });
    // Free Quantity Required in Sale back to No
    await app.select('#freeQtyConditionOnSale', 'No');
    await app.sleep(2);
    await app.assertValue('#freeQtyConditionOnSale', 'No');
    // Close the settings panel
    await app.click('button.itemcontrolClose >> visible=true');
    await app.sleep(2);
    // Leave the bill without saving
    await app.press('Alt+H');
    await app.waitText('Transaction data will be loss');
    await app.click('#btnYes', { insideModal: true });
    await app.sleep(3);
  });
});
