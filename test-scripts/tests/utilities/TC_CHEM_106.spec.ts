// TC_CHEM_106: PharmaNxt search needs 3 or more characters; grid shows drug columns incl. Substitute
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: utilities   Priority: p2
// Tags: trade:chemist, trade:pharma, drug-helpline, search, boundary, passed
// Preconditions:
//   - Manual steps: /pharmanxt/pharmanxt-item-list -> type 2 characters, then 3 characters (e.g. 'par', 'para')
//   - KB: system-kb/modules/pharmanxt.md step 3 (type 3 or more characters; grid Item Name, Strength, Type, Packing, Mrp, Company, HSN Code, GST%, Substitute, Google)
// Expected:
//   - No search with 2 characters; with 3+ the grid lists Item Name, Strength, Type, Packing, Mrp, Company, HSN Code, GST%, Substitute, Google
// spec-hash: c244abdf7abf84c1
import { test, expect } from '../../lib/fixtures';

test('PharmaNxt search needs 3 or more characters; grid shows drug columns incl. Subs… → in QA GST Chemist → No search with 2 characters; with 3+ the grid lists Item Name, Streng…', { tag: ['@TC_CHEM_106', '@p2', '@utilities'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_106', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Chemist');
  await app.press('Alt+h');
  await app.sleep(3);
  // Header: Drug Helpline (PharmaNxt)
  await app.clickText('Drug Helpline');
  await app.waitText('PharmaNxt - Free Drug Helpline');
  await app.sleep(2);
  await app.assertText('Atleast type 3 character to search item');
  await app.click('#SearchBox');
  // Type 2 characters: pa
  await app.press('p');
  await app.press('a');
  await app.sleep(4);
  // 2 characters: no search, grid empty
  await app.assertVisible('xpath=//*[normalize-space()="No Rows To Show"]');
  // Third character: par
  await app.press('r');
  await app.sleep(5);
  // 3 characters: drugs starting with PAR are listed
  await app.assertVisible('xpath=//div[@role="row"]//div[@col-id="Item_Name"][starts-with(normalize-space(.),"PAR")]');
  // Substitute column per row
  await app.assertVisible('xpath=//div[@role="row"]//div[@col-id="0"][normalize-space()="Substitute"]');
  // Google column per row
  await app.assertVisible('xpath=//div[@role="row"]//div[@col-id="1"][normalize-space()="Google"]');
  // Column Item Name
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Item Name"]');
  // Column Strength
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Strength"]');
  // Column Type
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Type"]');
  // Column Packing
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Packing"]');
  // Column Mrp
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Mrp"]');
  // Column Company
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Company"]');
  // Column HSN Code
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="HSN Code"]');
  // Column GST%
  await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="GST%"]');
  await app.screenshot('TC_CHEM_106');
  await app.press('Alt+h');
  await app.sleep(3);
});
