// TC_MSTR_068: Open Master > Accounts Master > Ledger
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, trade:all, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Source: ai-projects e2e/scenarios/masters.md MS-01 (KB careportal_enriched_v5.csv#5fe16050, #f6bd22bb)
//   - Group: Ledger master (customer / vendor)
// Expected:
//   - A "Ledger Master" window lists all ledgers; a Create button (or F2) is available
// Destructive: yes
// spec-hash: 0b5ad0da1d4554f3
import { test, expect } from '../../lib/fixtures';

test('Open Master > Accounts Master > Ledger → in QA Billing General → A "Ledger Master" window lists all ledgers; a Create button (or F2) i…', { tag: ['@TC_MSTR_068', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_068', createsData: false });
  await app.useCompany('QA Billing General');
  await app.press('Alt+h');
  await app.sleep(2);
  // Ledger list (Alt+L)
  await app.press('Alt+l');
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.assertText('Create/F2');
  // Search box
  await app.assertVisible('input[placeholder="Search here.."]');
  // Column Ledger Name
  await app.assertVisible('xpath=//div[contains(concat(" ",@class," ")," ag-header-cell ")][contains(normalize-space(),"Ledger Name")]');
  // Column Station
  await app.assertVisible('xpath=//div[contains(concat(" ",@class," ")," ag-header-cell ")][contains(normalize-space(),"Station")]');
  // Column Balance
  await app.assertVisible('xpath=//div[contains(concat(" ",@class," ")," ag-header-cell ")][contains(normalize-space(),"Balance")]', { note: 'Column Balance' });
  // Column Action
  await app.assertVisible('xpath=//div[contains(concat(" ",@class," ")," ag-header-cell ")][contains(normalize-space(),"Action")]');
  await app.assertVisible('xpath=(//button[starts-with(@id,"Grideditbtn")])[1]');
  await app.assertVisible('xpath=(//button[starts-with(@id,"Griddeletetbtn")])[1]');
  // Search Cash
  await app.fill('input[placeholder="Search here.."]', 'Cash');
  await app.sleep(3);
  // Matching row moves to top
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="LedgerName"][contains(normalize-space(),"Cash")]');
  await app.assertNoText('Something went wrong');
  await app.screenshot('TC_MSTR_068');
  await app.press('Escape');
});
