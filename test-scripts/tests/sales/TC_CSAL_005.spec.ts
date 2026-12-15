// TC_CSAL_005: Super admin can save a back-dated sale bill when the role power would block an operator
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, permissions, date, passed
// Preconditions:
//   - Settings: Control Room > Sale BackDate Billing = Yes; User Power 54 (Back Date Billing Allowed) = Receive for operators
//   - Manual steps: Log in as super admin -> Sale > Bill -> yesterday's date -> add item -> Save
//   - KB: sales-purchase/13 M1 (power check runs only when issuperadmin != 1); careportal:297065#0, careportal:308444#0 (re-checked)
//   - Open question: re-checked KB - careportal:297065 (back-date billing enabled per role by the Administrator) and careportal:308444 (Sale BackDate Billing = Yes) say nothing about a super-admin bypass; only code (13 M1) shows it. Is the bypass intended?
//   - Settings: Sale BackDate Billing = Yes (already Yes)
//   - User: the session user is the company owner / super admin
// Expected:
//   - Bill is saved with yesterday's date
// Destructive: yes
// spec-hash: c1b6af436a48504b
import { test, expect } from '../../lib/fixtures';

test('Super admin can save a back-dated sale bill when the role power would block an… → in QA Pharma Distribution → set Sale BackDate Billing = Yes → save → Bill is saved with yesterday\'s date', { tag: ['@TC_CSAL_005', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_005', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Sale BackDate Billing = Yes', 'User Power 54 = Receive for operators'] });
  // Precondition: Sale BackDate Billing = Yes
  await app.ensureSetting('Sale BackDate Billing = Yes', { optionalEnv: true });
  // Precondition: User Power 54 = Receive for operators
  await app.ensureSetting('User Power 54 = Receive for operators', { optionalEnv: true });
  await app.setSetting('Sale BackDate Billing = Yes');
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Shortcut: new Sale Bill
  await app.press('Alt+N');
  await app.waitText('Party Name');
  await app.sleep(4);
  // Yesterday's date
  await app.fill('xpath=//input[starts-with(@id,"txtbillDate")]', '{today-1}');
  await app.sleep(1);
  await app.assertValue('xpath=//input[starts-with(@id,"txtbillDate")]', '{today-1}');
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  await app.screenshot('TC_CSAL_005_date');
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Interstate"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Bill number
  await app.readValue('xpath=//input[contains(@formcontrolname,"ntryNo") or contains(@formcontrolname,"billNo")]', 'bn');
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Type the item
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
  await app.sleep(3);
  // Item row
  await app.click('xpath=//ngb-modal-window//div[@col-id="Product"][normalize-space()="QA_Item_GST12"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Batch window (only when the item has several batches): take QAB1
  await app.press('Enter', { target: 'xpath=//ngb-modal-window//div[@col-id="batchName"][normalize-space()="QAB1"]', optional: true, note: 'Batch window (only when the item has several batches): take QAB1' });
  await app.sleep(1.5);
  await app.assertVisible('#txt-quantity-0:focus');
  await app.press('Control+A');
  // Quantity 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1.5);
  // Save
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  // Saved (print window)
  await app.waitText('Format');
  await app.screenshot('TC_CSAL_005');
  // Close print popup
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(4);
  // Next bill opened: close its party list
  await app.press('Escape', { optional: true });
  await app.sleep(1.5);
  // Close the next (empty) bill
  await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { insideModal: true });
  await app.sleep(1.5);
  // Exit without saving, when asked
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Dashboard
  await app.press('Alt+H');
  await app.sleep(3);
  // Sale bill list
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  await app.sleep(4);
  // Period drop-down
  await app.clickText('Today');
  await app.sleep(1);
  // Yesterday
  await app.clickText('Yesterday');
  await app.sleep(4);
  // Our bill is listed with yesterday's date
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.bn}"]][contains(.,"{today-1}")][contains(.,"QA_Party_Interstate")]');
  await app.screenshot('TC_CSAL_005_list');
  await app.cleanup(async () => {
    // Dashboard
    await app.press('Alt+H');
    await app.sleep(3);
  });
});
