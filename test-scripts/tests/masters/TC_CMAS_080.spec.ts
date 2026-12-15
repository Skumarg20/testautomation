// TC_CMAS_080: Item Default Search By? = Description makes the list search the description
// Source YAML: test-cases/trades/common_masters_admin.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:all, settings, list, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Item Default Search By? = Description (crawl value)
//   - KB: settings crawl; careportal:308460#0, careportal:296789#0, jira:MBC-3308
//   - Answered from KB: careportal:308460 / 296789 - 'Default Search By in Item List?' sets the item list search basis; jira:MBC-3308 - the option selected must be auto-set as the search option when the item list opens.
// Expected:
//   - Item list search-by shows Description as the default
// Destructive: yes
// spec-hash: 96000640e7d8e9cc
import { test, expect } from '../../lib/fixtures';

test('Item Default Search By? = Description makes the list search the description → in QA Billing General → set Item Default Search By? = Description → Item list search-by shows Description as the default', { tag: ['@TC_CMAS_080', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_080', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Item Default Search By? = Description'] });
  // Precondition: Item Default Search By? = Description
  await app.ensureSetting('Item Default Search By? = Description', { optionalEnv: true });
  await app.press('Alt+h');
  await app.sleep(2);
  await app.setSetting('Item Default Search By? = Description');
  await app.assertSetting('Item Default Search By? = Description');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  // (YAML value, not used by assert_visible: Search-by select present)
  await app.assertVisible('xpath=//select[@id="mrgSearchBox"]');
  // (YAML value, not used by assert_visible: Description pre-selected)
  await app.assertVisible('xpath=//select[@id="mrgSearchBox"]/option[@selected or position()=1][normalize-space()="Description"]', { optional: true });
  await app.readValue('#mrgSearchBox', 'sb1');
  await app.assertSame('{ctx.sb1}', 'Description');
  await app.fill('input[placeholder="Search here.."]', 'QA_Item');
  await app.sleep(3);
  await app.assertVisible('xpath=//div[@role="row"][.//div[@col-id="Product"][normalize-space()="QA_Item_GST12"]]');
  await app.screenshot('TC_CMAS_080_desc');
  await app.press('Alt+h');
  await app.sleep(2);
  await app.setSetting('Item Default Search By? = Any Where');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  await app.sleep(2);
  await app.readValue('#mrgSearchBox', 'sb2');
  await app.assertSame('{ctx.sb2}', 'Any Where');
  await app.screenshot('TC_CMAS_080');
});
