// TC_CSAL_140: Party filter list contains only parties that have sale bills in the financial year
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p3
// Tags: trade:all, list, filter, passed
// Preconditions:
//   - Data: party QA_NoBill without bills
//   - KB: procedure dbo.GetTransactionFilterData (distinct ledgers joined to bills of the type within FY)
//   - Data: the steps create a fresh QA_ party without bills ({{party_name}}) instead of QA_NoBill
// Expected:
//   - QA_NoBill is not in the party filter dropdown
// Destructive: yes
// spec-hash: bd6a621c5cea9330
import { test, expect } from '../../lib/fixtures';

test('Party filter list contains only parties that have sale bills in the financial y… → in QA Computer Hardware → save → QA_NoBill is not in the party filter dropdown', { tag: ['@TC_CSAL_140', '@p3', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_140', verifiedOn: '2026-11-19', createsData: true });
  await app.useCompany('QA Computer Hardware');
  await app.press('Alt+H');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  // Shortcut Alt+L: Ledger list
  await app.press('Alt+l');
  await app.sleep(5);
  // Create Party
  await app.press('F2');
  await app.waitText('Create Party');
  await app.sleep(2);
  // New QA_ party, unique per run (no bills)
  await app.fill('#txtlegername', '{{party_name}}');
  await app.readValue('#txtlegername', 'pty');
  await app.click('#ddlstation');
  // Station Others
  await app.fill('#ddlstation', 'Oth');
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  // Mobile (required)
  await app.fill('#txtMobile', '{{mobile}}', { saveAs: 'mob_1' });
  // Save the party
  await app.click('#btn-Save');
  await app.waitText('Record Saved Successfully');
  await app.sleep(2);
  // Leave the ledger form
  await app.press('Escape');
  await app.sleep(2);
  await app.press('Alt+H');
  await app.sleep(3);
  // Sale Bill list
  await app.press('Alt+m');
  await app.waitText('Invoice List');
  await app.sleep(3);
  // F10 Filter
  await app.press('F10');
  await app.waitText('GST Invoice Filters');
  await app.sleep(2);
  // Party filter: opens the Ledger List
  await app.press('Space', { target: 'xpath=//ngb-modal-window//button[@formcontrolname="Party"]', note: 'Party filter: opens the Ledger List' });
  await app.waitText('Ledger List');
  await app.sleep(2);
  // A party with sale bills is listed
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id][normalize-space()="QA_Party_Debtor"]]');
  // The new party without bills is not listed
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id][normalize-space()="{ctx.pty}"]]');
  // QA_Party_085 (orders only, no sale bills) is not listed
  await app.assertNotVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id][normalize-space()="QA_Party_085"]]');
  await app.screenshot('TC_CSAL_140');
  await app.cleanup(async () => {
    // Close the Ledger List
    await app.press('Escape');
    await app.sleep(1.5);
    // Close the filter
    await app.press('Escape');
    await app.sleep(1.5);
    await app.press('Alt+H');
    await app.sleep(3);
  });
});
