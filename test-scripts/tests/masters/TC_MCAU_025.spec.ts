// TC_MCAU_025: Only one Unique value parameter can be linked with barcode
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:mobile, trade:computer, trade:automobile, masters, negative, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Manual steps: Parameter Wise group -> add 'IMEI' Unique value with 'Link barcode with this Parameter' = Yes -> add 'Serial No' Unique value and try Link barcode = Yes
//   - Open question: message text. Re-check 2026-11-17: PWI_Purchase_Import.docx#3 and #3.1 only repeat the rule (one unique-value parameter linked with barcode at a time); no message and no word on unsetting the first link
//   - KB: onedrive PWI_Purchase_Import.docx#3 ('Only 1 Parameter with unique value can be linked with barcode at a time'); ParameterConfiguration.isBarcodeLinked (09 doc 2.3); handlers onchangeBarcode / onchangeBarcodeManagement
// Expected:
//   - The second barcode link is refused (or the first is unset); the grid column 'Barcode Linked' shows Yes for one parameter only
// Destructive: yes
// spec-hash: 54425051ff8f25c7
import { test, expect } from '../../lib/fixtures';

test('Only one Unique value parameter can be linked with barcode → in QA Mobile Trade → pick QA_TmpBc_M025 → save → The second barcode link is refused (or the first is unset); the grid…', { tag: ['@TC_MCAU_025', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_025', createsData: false });
  await app.useCompany('QA Mobile Trade');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.press('Alt+h');
  await app.sleep(3);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search
  await app.fill('input[placeholder="Type to search"]', 'Multi Group', { insideModal: true });
  await app.sleep(2);
  // Open Master / Inventory Master / Multi Group
  await app.click('xpath=//p[normalize-space()="Master / Inventory Master / Multi Group"]', { insideModal: true });
  await app.sleep(2);
  await app.clickText('+', { optional: true });
  await app.press('F2', { optional: true });
  await app.waitText('Multi Group');
  await app.sleep(2);
  await app.fill('#txtGroupname', 'QA_TmpBc_M025');
  // Parameter Wise
  await app.click('#txtisParameter');
  await app.sleep(1);
  await app.fill('#txtparamname', 'IMEI');
  await app.select('#parammethod', 'Unique value');
  // Link barcode = Yes
  await app.clickText('Link barcode with this Parameter', { exact: false });
  await app.clickText('Save Parameter');
  await app.sleep(2);
  await app.click('#btnOk', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.fill('#txtparamname', 'Serial No');
  await app.select('#parammethod', 'Unique value');
  // Link barcode = Yes
  await app.clickText('Link barcode with this Parameter', { exact: false });
  await app.clickText('Save Parameter');
  await app.sleep(2);
  await app.click('#btnOk', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.screenshot('TC_MCAU_025');
  // IMEI barcode linked
  await app.assertVisible('xpath=//div[@role="row"][contains(.,"IMEI")][contains(.,"Yes")]');
  // Second link refused
  await app.assertNotVisible('xpath=//div[@role="row"][contains(.,"Serial No")][contains(.,"Yes")]');
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
  });
  await app.sleep(1.5);
  await app.cleanup(async () => {
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  await app.sleep(1.5);
  await app.cleanup(async () => {
    await app.press('Alt+h');
  });
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
  await app.sleep(1);
});
