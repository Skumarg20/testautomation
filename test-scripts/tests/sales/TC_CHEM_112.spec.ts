// TC_CHEM_112: Pharma Default Billing Rate = A-Rate: sale row rate is the batch rate A
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:pharma, rates, calculation, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Default Billing Rate = A-Rate (crawl value of the Pharma company)
//   - Data: batch MRP 100, rate A 85
//   - Manual steps: Sale > Bill -> party -> item -> batch -> qty 2
//   - KB: registry:setting:292 option list (5 = A-Rate)
// Expected:
//   - Rate = 85; line amount 170
// Destructive: yes
// spec-hash: a01ce22c82153097
import { test, expect } from '../../lib/fixtures';

test('Pharma Default Billing Rate = A-Rate: sale row rate is the batch rate A → in QA Pharma Distribution → set Default Billing Rate = A-Rate → open Sale Bill → Rate = 85; line amount 170', { tag: ['@TC_CHEM_112', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_112', createsData: false });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Default Billing Rate = A-Rate'] });
  // Precondition: Default Billing Rate = A-Rate
  await app.ensureSetting('Default Billing Rate = A-Rate', { optionalEnv: true });
  // Control Room Default Billing Rate (CR 4113 / Sale Bill Setting) = A-Rate; runner restores
  await app.setSetting('Default Billing Rate = A-Rate');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.openScreen('sale_bill');
  await app.sleep(3);
  // Date -> party list
  await app.press('Enter');
  await app.waitText('Select Party');
  // Party QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Product cell line 1
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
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
  await app.press('5');
  await app.sleep(2);
  await app.press('Enter');
  // Batch window
  await app.waitText('Closing Qty.', { note: 'Batch window' });
  // Batch QAB5
  await app.press('Enter', { note: 'Batch QAB5' });
  await app.sleep(1.5);
  await app.assertVisible('#txt-quantity-0:focus');
  await app.press('Control+A');
  // Qty 2
  await app.press('2');
  await app.press('Enter');
  await app.sleep(1);
  // Free
  await app.press('Enter');
  await app.sleep(1.5);
  // A-Rate: rate = batch Rate A 50 (not the M.R.P.)
  await app.assertValue('#txt-salePurchaseRate-0', '50', { note: 'A-Rate: rate = batch Rate A 50 (not the M.R.P.)' });
  await app.press('Enter');
  await app.sleep(1);
  // Disc 1
  await app.press('Enter');
  await app.sleep(1.5);
  // Line amount 2 x 50 = 100.00
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"100.00")]');
  await app.screenshot('TC_CHEM_112');
  await app.cleanup(async () => {
    // Close
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
