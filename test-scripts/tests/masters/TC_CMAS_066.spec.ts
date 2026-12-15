// TC_CMAS_066: Print Name Required? and Product Alias Required? = Yes add their fields to Create Item
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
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
import * as ui from '../../lib/crUi';

// Reviewer remark (TestCase_withRemark (1)(Item).csv, 14-Dec-2026): "After changing Alias setting as Yes still Product
// Alias Required field not visible" - the reviewer saw the same: a failure on the alias field is the app.
// Both settings are now changed on the Control Room screen (the quick change left the alias dropdown empty) and the
// page is reloaded after the change (as the reviewer asks for TC_CMAS_065); they are put back on the screen at the end.

test('Print Name Required? and Product Alias Required? = Yes add their fields to Crea… → in QA Chemist → The Print Name and Alias fields appear with Yes and are hidden with No', { tag: ['@TC_CMAS_066', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_066', createsData: false });
  await app.useCompany('QA Chemist');
  // Precondition: Print Name Required? = Yes and Product Alias Required? = Yes
  const pn0 = await ui.screenSet(app, 'select#ddl1009', 'Yes', 'Print Name Required?');
  const al0 = await ui.screenSet(app, 'select#ddl4180', 'Yes', 'Product Alias Required?');
  try {
  await app.reload();
  await app.sleep(6);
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
  // Product Alias shown (soft: the reviewer saw it missing too)
  await expect.soft(app.page.locator('#btnMultiAlis'), 'Product Alias field shown with Yes').toBeVisible();
  await app.screenshot('TC_CMAS_066_yes');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.sleep(1);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
  await app.press('Alt+h');
  await app.sleep(2);
  await ui.screenSet(app, 'select#ddl1009', 'No', 'Print Name Required?');
  await ui.screenSet(app, 'select#ddl4180', 'No', 'Product Alias Required?');
  await app.reload();
  await app.sleep(6);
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
  } finally {
    await ui.screenSet(app, 'select#ddl1009', pn0, 'Print Name Required?');
    await ui.screenSet(app, 'select#ddl4180', al0, 'Product Alias Required?');
  }
});
