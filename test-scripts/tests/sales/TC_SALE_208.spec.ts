// TC_SALE_208: Verify the functioning of Ask Bill No. under all conditions
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-062 (Sale checklist row 62)
//   - Group: Settings toggles
//   - Needs: changes tenant settings, xdist group
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
//   - Setting: Ask Bill No. (Sale Bill Setting > Advance Setting) is set by the steps to No, OnLeftArrowKey, Yes and back to No
// Expected:
//   - Ask Bill No. = No / OnLeftArrowKey: Bill No. is disabled with No; with OnLeftArrowKey the Left arrow key in a blank grid line moves the cursor to Bill No.
//   - Ask Bill No. = Yes: a new sale bill starts with the cursor on Bill No.
//   - Typing a different Bill No. asks: Change BillNo? Are you sure want to change BillNo.
// Destructive: yes
// spec-hash: b408def25b3bd4da
import { test, expect } from '../../lib/fixtures';

test('Verify the functioning of Ask Bill No. under all conditions → in QA Garment → open Sale Bill → Ask Bill No. = No / OnLeftArrowKey: Bill No. is disabled with No; wit…', { tag: ['@TC_SALE_208', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_208', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  await app.openScreen('sale_bill');
  // Close the Set Transaction Preferences popup and click the first Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Settings icon on the sale bill
  await app.clickText('Settings');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Advance Setting');
  // Ask Bill No. = No
  await app.select('#askBillNo', 'No');
  // Close the settings panel (applies the setting)
  await app.press('Escape');
  // No: Bill No. cannot be entered
  await app.assertDisabled('[formcontrolname="entryNo"]');
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Left arrow in the blank line does nothing
  await app.press('ArrowLeft', { target: '#txt-tmp_barcode-0' });
  await app.assertDisabled('[formcontrolname="entryNo"]');
  await app.clickText('Settings');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Advance Setting');
  // Ask Bill No. = OnLeftArrowKey
  await app.select('#askBillNo', 'OnLeftArrowKey');
  await app.press('Escape');
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Left arrow in the blank line moves the cursor to Bill No.
  await app.press('ArrowLeft', { target: '#txt-tmp_barcode-0' });
  // Type in the focused Bill No.
  await app.press('5');
  await app.press('Enter');
  // The bill number is being changed
  await app.waitText('Are you sure want to change BillNo');
  // Keep the automatic number
  await app.click('#No', { insideModal: true });
  // Close the Series window that follows
  await app.press('Escape');
  await app.assertEnabled('[formcontrolname="entryNo"]');
  await app.clickText('Settings');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Advance Setting');
  // Ask Bill No. = Yes
  await app.select('#askBillNo', 'Yes');
  await app.press('Escape');
  // Leave the bill; Yes takes effect on a new bill
  await app.press('Alt+H');
  // Transaction data will be loss - Yes
  await app.click('#btnYes', { insideModal: true });
  await app.openScreen('sale_bill');
  await app.assertEnabled('[formcontrolname="entryNo"]');
  // Yes: the new bill starts with the cursor on Bill No.
  await app.press('5');
  await app.press('Enter');
  await app.waitText('Are you sure want to change BillNo');
  await app.click('#No', { insideModal: true });
  await app.press('Escape');
  await app.clickText('Settings');
  await app.waitText('Sale Bill Setting');
  await app.clickText('Advance Setting');
  // Put Ask Bill No. back to No (default)
  await app.select('#askBillNo', 'No');
  await app.press('Escape');
  await app.assertDisabled('[formcontrolname="entryNo"]');
  await app.screenshot('TC_SALE_208');
});
