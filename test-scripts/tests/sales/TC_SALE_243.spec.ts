// TC_SALE_243: Check pagination is working on party window
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-009 (Sale checklist row 9)
//   - Group: General
//   - Needs: any trade
//   - Data: 28 ledgers in the company, incl. 21 debtors QA_Pg_01..QA_Pg_21 created for this case (Station Others) so the Select Party list is longer than one screen (26 rows); last ledger alphabetically is Sample Ledger
//   - Setting: Ask Party in Retail Billing = Don't Ask (new bill starts on Cash Account; Space on Party Name opens Select Party)
// Expected:
//   - The Select Party window shows 'Total No of Ledgers' with all ledgers; rows past the first screen load when the list is scrolled and can be picked
// spec-hash: 958941a289bc72c8
import { test, expect } from '../../lib/fixtures';

test('Check pagination is working on party window → in QA Billing General → The Select Party window shows \'Total No of Ledgers\' with all ledgers…', { tag: ['@TC_SALE_243', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_243', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Ask Party in Retail Billing = Don\'t Ask'] });
  // Precondition: Ask Party in Retail Billing = Don't Ask
  await app.ensureSetting('Ask Party in Retail Billing = Don\'t Ask', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Open the Select Party window
  await app.press('Space', { target: '[formcontrolname="ledgerName"]', note: 'Open the Select Party window' });
  await app.waitText('Total No of Ledgers');
  await app.sleep(4);
  // First page shows the first ledgers
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Pg_01"]');
  // Rows past the first screen are loaded too (28 ledgers)
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="QA_Pg_21"]');
  await app.screenshot('TC_SALE_243');
  // Scroll to the last ledger (28th row) and pick it
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Sample Ledger"]', { insideModal: true, note: 'Scroll to the last ledger (28th row) and pick it' });
  await app.sleep(2);
  // Party taken from the end of the list
  await app.assertValue('[formcontrolname="ledgerName"]', 'Sample Ledger');
  // Close the bill without saving
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true });
});
