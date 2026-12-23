// TC_SALE_182: Duplicate bill number
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, app_defect
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md AJ-149 (Ajay row 149)
//   - Group: Bill lifecycle (create, modify, delete)
//   - Manual steps: Attempt duplicate bill number
//   - Needs: any trade
//   - Setting: Ask Bill No. (sale bill Settings panel > Advance Setting #askBillNo) = No by default; the steps set it to Yes for the check and back to No at the end (restore steps do not run while the defect is open: set it back by hand)
//   - Data: the steps save one Cash Account bill (QA_Item_GST5 x1) and remember its number, then type that number in a new bill
// Expected:
//   - Typing the number of an existing sale bill in the Bill No. of a new bill shows a 'Bill No already exists' alert and the number is not accepted
// Known issue: yes
// Destructive: yes
// spec-hash: 706f32dd5b06a9b9
import { test, expect } from '../../lib/fixtures';

test('Duplicate bill number → in QA Billing General → pick QA_Item_GST5 → save → Typing the number of an existing sale bill in the Bill No. of a new b…', { tag: ['@TC_SALE_182', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_182', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Billing General', { preconds: ['Advance Setting #askBillNo) = No by default'] });
  // Precondition: Advance Setting #askBillNo) = No by default
  await app.ensureSetting('Advance Setting #askBillNo) = No by default', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill (Cash Account)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // Number this bill will get
  await app.readValue('[formcontrolname="entryNo"]', 'billno');
  // Open Select Item
  await app.press('Space', { target: '#txt-itemLinkID-0', note: 'Open Select Item' });
  await app.waitText('Total no of items');
  await app.sleep(2);
  await app.clickText('QA_Item_GST5', { insideModal: true });
  await app.press('Enter');
  await app.press('1', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.press('Enter', { target: '#txt-discount1-0' });
  // Leave the grid
  await app.clickText('Bill No.');
  // Save (first F10 stops on Mobile No.)
  await app.press('F10');
  await app.sleep(2);
  await app.press('F10');
  // Bill {ctx.billno} now exists
  await app.waitText('Sale Bill Saved Successfully');
  // Close the Print window
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(2);
  // Sale Bill Setting panel
  await app.click('#aControlRoomSetting');
  await app.sleep(2);
  await app.clickText('Advance Setting', { insideModal: true });
  // Ask Bill No. = Yes (bill number is checked when typed)
  await app.select('#askBillNo', 'Yes');
  await app.press('Escape');
  await app.sleep(2);
  // Close the blank bill so the next one uses the new setting
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(2);
  // Fresh sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(3);
  // Type the number of the bill just saved
  await app.fill('[formcontrolname="entryNo"]', '{ctx.billno}');
  await app.press('Enter', { target: '[formcontrolname="entryNo"]' });
  await app.sleep(3);
  // The duplicate number is refused (cursor stays in Bill No.)
  await app.assertVisible('[formcontrolname="entryNo"]:focus');
  await app.screenshot('TC_SALE_182');
  // Expected per KB: a "Bill No already exists" alert; the app shows nothing (FAILS)
  await app.assertText('already exist');
  // Restore part - give a free number
  await app.fill('[formcontrolname="entryNo"]', '{ctx.billno+1}');
  await app.click('#aControlRoomSetting');
  await app.sleep(2);
  await app.clickText('Advance Setting', { insideModal: true });
  // Put Ask Bill No. back to No
  await app.select('#askBillNo', 'No');
  await app.press('Escape');
  await app.sleep(2);
  // Close the bill
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
});
