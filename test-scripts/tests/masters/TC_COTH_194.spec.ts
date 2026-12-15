// TC_COTH_194: Daily flow 23: a party with outstanding bills cannot be deleted
// Source YAML: test-cases/trades/common_other_e2e.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:all, e2e, delete, unverified, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Data: customer with an unpaid bill
//   - Open question: re-checked KB (code) - ledger delete checks for transactions but the message is not quoted.
//   - KB: reviewer-notes-ledger-master.md (delete checks whether transactions exist), LedgerMaster/Delete (re-checked)
// Expected:
//   - Delete is refused and the ledger and its bills stay
// Destructive: yes
// spec-hash: a4b47108884ef58b
import { test, expect } from '../../lib/fixtures';

test('Daily flow 23: a party with outstanding bills cannot be deleted → in QA Computer Hardware → pick QA_Party_Debtor → Delete is refused and the ledger and its bills stay', { tag: ['@TC_COTH_194', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_194', createsData: false });
  await app.useCompany('QA Computer Hardware');
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  // Search QA_Party_Debtor
  await app.fill('input[placeholder="Search here.."]', 'QA_Party_Debtor');
  await app.sleep(3);
  // Party with sale bills
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Party_Debtor"]]');
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Party_Debtor"]]', 'before');
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Party_Debtor"]]');
  // Delete icon
  await app.click('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Party_Debtor"]]//button[starts-with(@id,"Griddeletetbtn")]');
  await app.waitText('Are you sure you want to delete');
  await app.click('#btnYes', { insideModal: true });
  await app.sleep(3);
  // Delete refused
  await app.assertNoText('Record deleted successfully');
  await app.screenshot('TC_COTH_194_msg');
  await app.press('Escape', { optional: true });
  await app.sleep(1);
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(3);
  // Search QA_Party_Debtor
  await app.fill('input[placeholder="Search here.."]', 'QA_Party_Debtor');
  await app.sleep(3);
  // Party still listed
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Party_Debtor"]]');
  await app.readValue('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Party_Debtor"]]', 'after');
  // Same balance
  await app.assertSame('{ctx.before}', '{ctx.after}', { note: 'Same balance' });
  await app.press('Alt+h');
  await app.sleep(2);
  // Sale Bill list
  await app.press('Alt+m');
  await app.waitText('Invoice List');
  await app.sleep(3);
  // Its bill is still in the sale list
  await app.assertVisible('xpath=//div[@role="row"][contains(.,"QA_Party_Debtor")]');
  await app.screenshot('TC_COTH_194');
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.sleep(2);
  });
});
