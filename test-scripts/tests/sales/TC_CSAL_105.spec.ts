// TC_CSAL_105: Return of Bills = Single picks the last bill of the party automatically
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, sale-return, passed
// Preconditions:
//   - Data: QA_Party1 with two bills
//   - Manual steps: Sale > Return Challan (+) -> party -> Return of Bills = Single
//   - KB: careportal:308765 (Single picks last bill no., date and amount; Manual needs bill no.)
//   - Data: the steps save a 360.00 cash bill first (Cash Account stands for QA_Party1)
//   - Setting: Sale Return Challan = Yes
// Expected:
//   - Bill No., Date and Amount of the party's last bill are filled; items of that bill are offered with check marks
// Destructive: yes
// spec-hash: 9b692a52e15322db
import { test, expect } from '../../lib/fixtures';

test('Return of Bills = Single picks the last bill of the party automatically → in QA Grocery → set Sale Return Challan = Yes → save → Bill No., Date and Amount of the party\'s last bill are filled; items…', { tag: ['@TC_CSAL_105', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_105', verifiedOn: '2026-11-20', createsData: true });
  await app.useCompany('QA Grocery', { preconds: ['Sale Return Challan = Yes'] });
  // Precondition: Sale Return Challan = Yes
  await app.ensureSetting('Sale Return Challan = Yes', { optionalEnv: true });
  // Shows Sale > Return Challan in the menu
  await app.setSetting('Sale Return Challan = Yes');
  // New sale bill (shortcut)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // Click the Product cell of row 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Open the item list from Product cell (row 1)
  await app.press('Enter', { target: '#txt-itemLinkID-0', note: 'Open the item list from Product cell (row 1)' });
  await app.waitText('Select Item');
  // Item list loaded
  await app.waitText('Total no of items');
  await app.sleep(2);
  // Search QA_Item_GST12 (new QA_ items now come first in the list)
  await app.fill('input#searchItems', 'QA_Item_GST12', { insideModal: true });
  await app.sleep(2);
  // Item found in the list
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Item_GST12")]');
  // Pick QA_Item_GST12
  await app.press('Enter', { target: 'input#searchItems', note: 'Pick QA_Item_GST12' });
  // MRP window
  await app.waitText('Closing Qty.');
  await app.sleep(1);
  // Take the MRP line
  await app.press('Enter');
  await app.press('Control+a', { target: '#txt-unitToEnteredValue-0' });
  await app.press('3', { target: '#txt-unitToEnteredValue-0' });
  await app.sleep(0.5);
  await app.assertValue('#txt-unitToEnteredValue-0', '3');
  // Quantity 3
  await app.press('Enter', { target: '#txt-unitToEnteredValue-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  // Line done
  await app.press('Enter', { target: '#txt-discount2-0' });
  await app.sleep(1);
  // 3 x 120 = 360.00
  await app.assertVisible('xpath=//div[contains(text(),"Invoice Value")][contains(normalize-space(.),"360.00")]');
  // Customer Name (mandatory in QA Grocery)
  await app.fill('[formcontrolname="PatientName"]', 'QA_Ret105');
  // Bill no. of this bill
  await app.readValue('[formcontrolname="entryNo"]', 'bn');
  // Save
  await app.press('F10');
  await app.sleep(1);
  // Save (second F10 from Bill Discount)
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  // Save payment
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  // Saved
  await app.waitText('Sale Bill Saved Successfully');
  await app.waitText('Select Format');
  // Close print popup; a new bill opens
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(2);
  // Close the new empty bill
  await app.press('Escape');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Dashboard
  await app.press('Alt+h');
  await app.sleep(2);
  // Side menu Purchase icon (so the Sale group opens fresh)
  await app.click('xpath=//a[@id="menu146058447"]');
  await app.sleep(1);
  // Side menu Sale icon
  await app.click('xpath=//a[@id="menu112725066"]');
  await app.sleep(1);
  // Sale > Return Challan (+) (open_screen fails in this session)
  await app.click('xpath=//a[@title="Return Challan" and starts-with(@id,"menu-2-")]/following-sibling::a[contains(@class,"addLInks")]');
  await app.waitText('Party Name');
  await app.sleep(2);
  // Party Cash Account -> Bill Details popup
  await app.press('Enter');
  await app.waitText('Returns of Bills');
  await app.sleep(1);
  // Return of Bills = Single
  await app.assertValue('#returnOfBill', 'Single');
  // Bill No. = the party's last bill (just saved)
  await app.assertValue('#txtbillNo', '{ctx.bn}');
  // Its date
  await app.assertValue('#txtbillDate', '{today}');
  // Its amount
  await app.assertValue('#txttotaliteminvoice', '360.00');
  await app.screenshot('TC_CSAL_105_single');
  // Ok
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
  await app.waitText('Loading Bills');
  await app.sleep(1.5);
  // Items of that bill
  await app.assertVisible('xpath=//ngb-modal-window//*[contains(normalize-space(.),"Bill No. : {ctx.bn}")]');
  // QA_Item_GST12 3 + 0 at 120.00 offered
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Item_GST12") and contains(.,"3 + 0") and contains(.,"120.00")]');
  // The item line has a check box to tick
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][contains(.,"QA_Item_GST12")]//span[contains(@class,"ag-selection-checkbox") and not(contains(@class,"ag-hidden"))]');
  await app.screenshot('TC_CSAL_105_items');
  await app.cleanup(async () => {
    // Clean-up: close without saving
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
