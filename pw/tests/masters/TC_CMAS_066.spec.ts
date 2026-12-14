// TC_CMAS_066: Print Name Required? and Product Alias Required? = Yes add their fields to Create Item
// Source YAML: testcases/trades/common_masters_admin.yaml (converted by tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:all, settings, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Print Name Required? = Yes and Product Alias Required? = Yes, then No
//   - KB: settings crawl (chemist Yes, pharma No); careportal:306937#0, careportal:307462#0
//   - Answered from KB: careportal:306937 - 'Print Name Required?' = Yes enables the Item Print Name field in Item Master; careportal:307462 - 'Product Alias Required?' = Yes enables Product Alias.
// Expected:
//   - The Print Name and Alias fields appear with Yes and are hidden with No
// Destructive: yes
// spec-hash: da4a508513d4f09c
import { test, expect } from '../../lib/fixtures';

test('Print Name Required? and Product Alias Required? = Yes add their fields to Crea… → in QA Chemist → The Print Name and Alias fields appear with Yes and are hidden with No', { tag: ['@TC_CMAS_066', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_066', createsData: false });
  await app.useCompany('QA Chemist', { preconds: ['Print Name Required? = Yes and Product Alias Required? = Yes'] });
  // Precondition: Print Name Required? = Yes and Product Alias Required? = Yes
  await app.ensureSetting('Print Name Required? = Yes and Product Alias Required? = Yes', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  await app.setSetting('Print Name Required? = Yes');
  await app.assertSetting('Print Name Required? = Yes');
  await app.setSetting('Product Alias Required? = Yes');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Print Name shown
  await app.assertVisible('#txtPrintName');
  // Product Alias shown
  await app.assertVisible('#btnMultiAlis');
  await app.screenshot('TC_CMAS_066_yes');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
  await app.press('Alt+h');
  await app.sleep(2);
  await app.setSetting('Print Name Required? = No');
  await app.setSetting('Product Alias Required? = No');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  await app.assertNotVisible('#txtPrintName');
  await app.assertNotVisible('#btnMultiAlis');
  await app.screenshot('TC_CMAS_066_no');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
