// TC_CSAL_106: Manual Return Allow In Sale = No hides the Manual return option
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, settings, sale-return, passed
// Preconditions:
//   - Settings: Control Room > Manual Return Allow In Sale (CR 4444) = No, then Yes
//   - KB: registry 4444; lookup 1172 ReturnofBillsSale (1 Single, 2 Manual); careportal:307486#0, careportal:296721#0 (re-checked)
//   - Open question: re-checked KB - careportal:307486 / 296721 cover the Sale Return Credit Setting window and enabling Sale Return, not setting 4444; whether No hides 'Manual' or blocks it at save is still unknown.
//   - Setting: Ask Party in Retail Billing (Sale) = Don't Ask (QA Garment test setup: a new bill starts on Cash Account without the Select Party popup)
//   - Setting: Manual Return Allow In Sale (CR 4444, Control Room label shows only 341) was No; set No/Yes in the steps and back to No
// Expected:
//   - No: Returns of Bills offers only Single (return against a bill: Bill No., Date, Amount)
//   - Yes: Single and Manual are offered; Manual hides the bill fields (return without a bill)
// Destructive: yes
// spec-hash: cf8918bddd30dc95
import { test, expect } from '../../lib/fixtures';

test('Manual Return Allow In Sale = No hides the Manual return option → in QA Garment → set 341 = No → open Sale Return → No: Returns of Bills offers only Single (return against a bill: Bill…', { tag: ['@TC_CSAL_106', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_106', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Manual Return Allow In Sale = No', 'Ask Party in Retail Billing #1 = Don\'t Ask'] });
  // Precondition: Manual Return Allow In Sale = No
  await app.ensureSetting('Manual Return Allow In Sale = No', { optionalEnv: true });
  // Precondition: Ask Party in Retail Billing #1 = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing #1 = Don\'t Ask', { optionalEnv: true });
  // Control Room 'Manual Return Allow In Sale' (CR 4444; the row has no caption, shown as 341) = No
  await app.setSetting('341 = No');
  // Sale > Return (+)
  await app.openScreen('sale_return');
  // Bill Details window
  await app.waitText('Returns of Bills');
  await app.sleep(2);
  // No: only Single (bill-wise) return
  await app.assertOptions('#returnOfBill', 'Single');
  // Bill No. / Date / Amount of the bill to return
  await app.assertVisible('xpath=//ngb-modal-window//*[normalize-space()="Bill No."]');
  await app.screenshot('TC_CSAL_106_no');
  // Close Bill Details
  await app.press('Escape');
  await app.sleep(1);
  // Leave the return
  await app.press('Alt+h');
  // Transaction data will be loss? Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  // Manual Return Allow In Sale = Yes
  await app.setSetting('341 = Yes');
  // Sale > Return (+)
  await app.openScreen('sale_return');
  // Bill Details window
  await app.waitText('Returns of Bills');
  await app.sleep(2);
  // Yes: Manual is offered
  await app.assertOptions('#returnOfBill', 'Single | Manual');
  // Choose Manual
  await app.select('#returnOfBill', 'Manual', { note: 'Choose Manual' });
  await app.sleep(1);
  // Manual: no bill reference is asked (return without a bill)
  await app.assertNotVisible('xpath=//ngb-modal-window//*[normalize-space()="Bill No."]');
  await app.screenshot('TC_CSAL_106_yes');
  // Close Bill Details
  await app.press('Escape');
  await app.sleep(1);
  // Leave the return
  await app.press('Alt+h');
  // Transaction data will be loss? Yes
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  // Put the setting back (was No)
  await app.setSetting('341 = No');
});
