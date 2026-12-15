// TC_CMAS_031: Ledger list search keeps a trailing space and finds no match
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:all, list, defect, unverified, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Data: ledger QA_Search_Party
//   - Manual steps: Ledger list -> type 'QA_Search_Party ' (with a trailing space)
//   - KB: ledger-flow.md#search-filter-and-pagination (only leading whitespace trimmed; trailing space reaches the server); careportal:309025#0 (re-checked)
//   - Open question: re-checked KB - no doc on trimming the search text; expected behaviour (trim both ends) needs a product decision.
// Expected:
//   - Record whether the ledger is found; expected behaviour (trim both ends) needs product decision
// Destructive: yes
// spec-hash: 6033086264ab527d
import { test, expect } from '../../lib/fixtures';

test('Ledger list search keeps a trailing space and finds no match → in QA Billing General → pick QA_Party_Debtor → Record whether the ledger is found; expected behaviour (trim both end…', { tag: ['@TC_CMAS_031', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_031', createsData: false });
  await app.useCompany('QA Billing General');
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  // Search QA_Party_Debtor
  await app.fill('input[placeholder="Search here.."]', 'QA_Party_Debtor ');
  await app.sleep(3);
  await app.screenshot('TC_CMAS_031_space');
  await app.note('Trailing space result recorded by screenshot (expected: trimmed)');
  // Search QA_Party_Debtor
  await app.fill('input[placeholder="Search here.."]', 'QA_Party_Debtor');
  await app.sleep(3);
  // Without the space the party is listed
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="LedgerName"][normalize-space()="QA_Party_Debtor"]]');
  await app.screenshot('TC_CMAS_031');
  await app.press('Escape');
});
