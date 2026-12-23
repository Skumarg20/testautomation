// TC_PUR_017: If Order , Chalan Is not selected
// Source YAML: test-cases/library/purchase.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: purchase   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md PC-012 (Purchase checklist row 12)
//   - Group: Keyboard and navigation
//   - Needs: any trade
// Expected:
//   - Then Afetr party selected focus goes to Item Cell
// spec-hash: 03e2796620f32ac8
import { test, expect } from '../../lib/fixtures';

test('If Order , Chalan Is not selected → in QA Mobile Trade → go to /dashboard → Then Afetr party selected focus goes to Item Cell', { tag: ['@TC_PUR_017', '@p2', '@purchase'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_017', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA Mobile Trade');
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  // New Purchase Bill (Alt+P)
  await app.press('Alt+p');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Supplier (no pending purchase order / challan)
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Supplier"]', { insideModal: true, note: 'Pick QA_Supplier (no pending purchase order / challan)' });
  await app.press('Enter');
  await app.sleep(2.5);
  // Manual entry (only when the app asks)
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  // Invoice No. field
  await app.assertVisible('xpath=//input[starts-with(@id,"txtentryNo")][@id=//*[@id]/@id]');
  // Supplier Invoice No. QAP17
  await app.press('Q');
  await app.press('A');
  await app.press('P');
  await app.press('1');
  await app.press('7');
  // To Invoice Date
  await app.press('Enter');
  await app.sleep(1);
  // Invoice Date: today
  await app.press('Enter');
  await app.sleep(2);
  // No pending order/challan window
  await app.assertNotVisible('xpath=//ngb-modal-window[contains(.,"Pending")]');
  // Focus goes straight to the first Item cell
  await app.assertVisible('#txt-itemLinkID-0:focus');
  await app.screenshot('TC_PUR_017');
  await app.cleanup(async () => {
    // Close the unsaved bill
    await app.closeForm({ optional: true });
    // Yes, exit without saving
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
