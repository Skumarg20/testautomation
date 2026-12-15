// TC_CSAL_002: Bill date outside the financial year is rejected ('Date is not matching with Financial Year!')
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, validation, date, boundary, passed
// Preconditions:
//   - Data: company financial year known (e.g. 01-04-2026 to 31-03-2027)
//   - Manual steps: Sale > Bill > Create -> type a date one day after the FY end -> Enter
//   - KB: sales-purchase/13-configuration-and-number-series.md 2.2 (global.ts:19045, date picker min/max = FY dates)
//   - Settings: Sale Future Date Billing = Yes during the case (No in this company; set and put back by the steps)
// Expected:
//   - With Sale Future Date Billing = Yes, a bill date after the FY end shows Invalid Entry Date ! Date Should Be Between Financial Year. and the bill is not saved
//   - The date picker min/max are the FY dates (01-04-2026 .. 31-03-2027)
//   - With Future/Back Date Billing = No, Future Date Billing Not Allowed / Back Date Billing Not Allowed is shown first
// Destructive: yes
// spec-hash: 5a633d63ae371254
import { test, expect } from '../../lib/fixtures';

test('Bill date outside the financial year is rejected (\'Date is not matching with Fi… → in QA Computer Hardware → With Sale Future Date Billing = Yes, a bill date after the FY end sho…', { tag: ['@TC_CSAL_002', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_002', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Computer Hardware', { preconds: ['Sale Future Date Billing = Yes during the case'] });
  // Precondition: Sale Future Date Billing = Yes during the case
  await app.ensureSetting('Sale Future Date Billing = Yes during the case', { optionalEnv: true });
  // Allow future dates so that only the financial-year check can stop 01-04-2027 (with No, 'Future Date Billing Not Allowed' comes first)
  await app.setSetting('Sale Future Date Billing = Yes');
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
  // Company financial year 01-04-2026 to 31-03-2027 (header)
  await app.assertVisible('xpath=//*[contains(normalize-space(text()),"01-04-2026 to 31-03-2027")]');
  // Date picker limited to the financial year (min/max)
  await app.assertVisible('xpath=//input[contains(@class,"mydate")][@min="2026-04-01"][@max="2027-03-31"]');
  // Bill Date
  await app.click('xpath=//input[contains(@class,"mydate")]');
  await app.sleep(1);
  await app.press('Control+a');
  // Type the day after the FY end
  await app.fill('xpath=//input[contains(@class,"mydate")]', '01-04-2027');
  await app.press('Enter', { target: 'xpath=//input[contains(@class,"mydate")]' });
  await app.sleep(1);
  // 'Invalid Entry Date ! Date Should Be Between Financial Year.'
  await app.waitText('Date Should Be Between Financial Year');
  await app.screenshot('TC_CSAL_002');
  // Let the message go
  await app.sleep(8);
  // Try to save
  await app.press('F10');
  await app.sleep(2);
  await app.screenshot('TC_CSAL_002_save');
  // Nothing is saved (no print window)
  await app.assertNotVisible('xpath=//*[normalize-space()="Select Format"]');
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
    // Put it back (as found)
    await app.setSetting('Sale Future Date Billing = No');
    await app.assertSetting('Sale Future Date Billing = No');
  });
});
