// TC_COTH_161: Drug Helpline item search needs 3 characters and shows the item grid
// Source YAML: test-cases/trades/common_other_e2e.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: utilities   Priority: p2
// Tags: trade:chemist, trade:pharma, search, passed
// Preconditions:
//   - Data: company registered with PharmaNxt
//   - Manual steps: /pharmanxt/pharmanxt-item-list -> type 'pa', then 'para'
//   - KB: system-kb/modules/pharmanxt.md step 3
// Expected:
//   - 2 characters: no search; 3+: grid with Item Name, Strength, Type, Packing, Mrp, Company, HSN Code, GST%, Substitute, Google
//   - Title 'PharmaNxt - Free Drug Helpline (Beta Version !)'
// spec-hash: e6877115abf1e4f4
import { test, expect } from '../../lib/fixtures';

test('Drug Helpline item search needs 3 characters and shows the item grid → in QA GST Pharma Distribution → 2 characters: no search; 3+: grid with Item Name, Strength, Type, Pac…', { tag: ['@TC_COTH_161', '@p2', '@utilities'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_161', verifiedOn: '2026-11-18', createsData: false });
  await app.useCompany('QA GST Pharma Distribution');
  await app.press('Alt+H');
  await app.sleep(2);
  // Header: Drug Helpline
  await app.clickText('Drug Helpline');
  // PharmaNxt page
  await app.waitText('PharmaNxt - Free Drug Helpline (Beta Version !)');
  await app.assertText('Item Name');
  await app.assertText('Strength');
  await app.assertText('Type');
  await app.assertText('Packing');
  await app.assertText('Mrp');
  await app.assertText('Company');
  await app.assertText('HSN Code');
  await app.assertText('GST%');
  await app.assertText('Substitute');
  await app.assertText('Google');
  await app.click('input[placeholder="Find Item"]');
  // Type 'pa' (2 characters)
  await app.press('p');
  await app.press('a');
  await app.sleep(3);
  // 2 characters: no search, grid empty
  await app.assertVisible('xpath=//*[normalize-space()=\'No Rows To Show\']');
  // Now 'para'
  await app.press('r');
  await app.press('a');
  await app.sleep(5);
  // 3+ characters: items found
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")][contains(.,"PARA")]');
  await app.screenshot('TC_COTH_161');
});
