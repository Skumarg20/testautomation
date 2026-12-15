// TC_CMAS_033: Ledger Default Search By? decides the list search field
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:all, settings, list, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Control Room > Ledger Default Search By? = Name (crawl value), then another option
//   - KB: settings crawl; careportal:309025#0, jira:MBC-3308
//   - Open question: re-checked KB - careportal:309025 sets 'Ledger Default Search By?' but the option list is cut in the chunk; lookup 1136 LedgerMasterSearchBy has value 3 'D.L. No'. Other options still unknown.
// Expected:
//   - The ledger list search box searches by the chosen field
// Destructive: yes
// spec-hash: f8d1951ebcaabfdb
import { test, expect } from '../../lib/fixtures';

test('Ledger Default Search By? decides the list search field → in QA Billing General → set Ledger Default Search By? = Name → The ledger list search box searches by the chosen field', { tag: ['@TC_CMAS_033', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_033', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Ledger Default Search By? = Name'] });
  // Precondition: Ledger Default Search By? = Name
  await app.ensureSetting('Ledger Default Search By? = Name', { optionalEnv: true });
  await app.setSetting('Ledger Default Search By? = Name');
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  // Search Cash
  await app.fill('input[placeholder="Search here.."]', 'Cash');
  await app.sleep(3);
  // Name search finds Cash
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="LedgerName"][contains(normalize-space(),"Cash")]');
  await app.screenshot('TC_CMAS_033_name');
  await app.setSetting('Ledger Default Search By? = Mobile');
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  // Search placeholder names Mobile
  await app.assertVisible('input[placeholder*="Mobile"], input[placeholder*="mobile"]');
  await app.screenshot('TC_CMAS_033');
  await app.press('Escape');
});
