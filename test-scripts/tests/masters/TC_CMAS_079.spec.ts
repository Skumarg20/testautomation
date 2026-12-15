// TC_CMAS_079: Item list search with one character makes no search; item code and barcode search works from one character
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:all, list, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Item list -> search by Name 'Q' then 'QA'; switch search-by to Item Code and type one character
//   - KB: item-master-flow.md#3b (two-character floor except for itemcode and Barcode); #16 point 2
// Expected:
//   - One character by name gives no new result; two characters list matches; item code/barcode search runs from one character
// Destructive: yes
// spec-hash: ecebec0979bf0963
import { test, expect } from '../../lib/fixtures';

test('Item list search with one character makes no search; item code and barcode sear… → in QA Billing General → One character by name gives no new result; two characters list matche…', { tag: ['@TC_CMAS_079', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_079', createsData: false });
  await app.useCompany('QA Billing General');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  await app.readValue('xpath=//*[contains(text(),"Total no of items")]', 't0');
  await app.click('input[placeholder="Search here.."]');
  await app.press('Control+a');
  await app.press('Backspace');
  // One character
  await app.press('Q');
  await app.sleep(2.5);
  await app.readValue('xpath=//*[contains(text(),"Total no of items")]', 't1');
  // One character: list unchanged
  await app.assertSame('{ctx.t0}', '{ctx.t1}');
  // Now QA
  await app.press('A');
  await app.sleep(3);
  // (YAML value, not used by assert_visible: QA items listed)
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Item_GST12"]]');
  // (YAML value, not used by assert_not_visible: Only matching items)
  await app.assertNotVisible('xpath=//div[@role="row"]//div[@col-id="Product"][not(contains(translate(normalize-space(),"qa","QA"),"QA"))]');
  await app.screenshot('TC_CMAS_079');
});
