// TC_GARM_025: Link barcode with this Parameter: a second barcode-linked parameter is refused
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:garment, masters, negative, barcode, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Barcode Required = Parameter wise
//   - Manual steps: group with Size linked to barcode -> add Color with 'Link barcode with this Parameter' = Yes -> Save Parameter
//   - Answered from KB: design rule for the Unique Value input method - 'Link barcode with this Parameter' Yes/No radio, and 'Only 1 Parameter with unique value can be linked with barcode at a time' (onedrive PWI_Purchase_Import.docx#3.1); code analysis still says the warning branch is unreachable
//   - KB: item-master-flow.md 20i (Alert Warning 'You Have Linked More Then Two Barcode' at parameterinventoryconfig :849-850 UNREACHABLE; Barcode Linked column gated on isBarcodedRequired == '4' is commented out); onedrive PWI_Purchase_Import.docx#3.1
// Expected:
//   - Only one parameter stays barcode-linked - the second link (Color) is refused (code text 'You Have Linked More Then Two Barcode'); if the second link is silently accepted, raise a defect
//   - The Barcode Linked column shows Yes for one parameter only
// Destructive: yes
// spec-hash: 42f6b521d6b341bd
import { test, expect } from '../../lib/fixtures';

test('Link barcode with this Parameter: a second barcode-linked parameter is refused → in QA Garment → pick QA_TmpBc_025 → save → Only one parameter stays barcode-linked - the second link (Color) is…', { tag: ['@TC_GARM_025', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_025', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Barcode Required = Parameter wise'] });
  // Precondition: Barcode Required = Parameter wise
  await app.ensureSetting('Barcode Required = Parameter wise', { optionalEnv: true });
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
  await app.fill('#txtGroupname', 'QA_TmpBc_025');
  // Parameter Wise
  await app.click('#txtisParameter');
  await app.sleep(1);
  await app.fill('#txtparamname', 'Size');
  await app.select('#parammethod', 'Unique value');
  // Link barcode = Yes
  await app.clickText('Link barcode with this Parameter', { exact: false });
  await app.clickText('Save Parameter');
  await app.sleep(2);
  await app.click('#btnOk', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.fill('#txtparamname', 'Color');
  await app.select('#parammethod', 'Unique value');
  // Link barcode = Yes
  await app.clickText('Link barcode with this Parameter', { exact: false });
  await app.clickText('Save Parameter');
  await app.sleep(2);
  await app.click('#btnOk', { optional: true, insideModal: true });
  await app.sleep(1);
  await app.screenshot('TC_GARM_025');
  // Size barcode linked
  await app.assertVisible('xpath=//div[@role="row"][contains(.,"Size")][contains(.,"Yes")]');
  // Second link refused
  await app.assertNotVisible('xpath=//div[@role="row"][contains(.,"Color")][contains(.,"Yes")]');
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
