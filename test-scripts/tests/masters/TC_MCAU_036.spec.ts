// TC_MCAU_036: Multi Group list shows Group name and Type (Serial Wise / Parameter Wise)
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:mobile, trade:computer, trade:automobile, masters, list, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Data: one Serial No Wise group and one Parameter Wise group exist
//   - Manual steps: Master > Inventory Master > Multi Group (list)
//   - KB: item-and-pricing-masters.md 6.8 (MultigroupMasterComponent: columns Groupname, Type = 'Serial Wise' when isserialwise == 1 else 'Parameter Wise', Action; API group/GroupListNew)
// Expected:
//   - Both groups are listed with the correct Type
// Destructive: yes
// spec-hash: 2dee3ae18b149473
import { test, expect } from '../../lib/fixtures';

test('Multi Group list shows Group name and Type (Serial Wise / Parameter Wise) → in QA Mobile Trade → Both groups are listed with the correct Type', { tag: ['@TC_MCAU_036', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_036', createsData: false });
  await app.useCompany('QA Mobile Trade');
  await app.press('Alt+h');
  await app.sleep(3);
  // Mouse over the side menu
  await app.hover('#lft-dropdown');
  await app.sleep(1);
  // Menu search: Multi Group
  await app.fill('input[placeholder="Type to search"]', 'Multi Group', { insideModal: true });
  await app.sleep(2);
  // Open Master / Inventory Master / Multi Group
  await app.click('xpath=//p[normalize-space()="Master / Inventory Master / Multi Group"]', { insideModal: true });
  await app.waitText('Multi Group');
  await app.sleep(2);
  // Column Group name
  await app.assertVisible('xpath=//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="Group name" or normalize-space()="Group Name"]');
  // Column Type
  await app.assertVisible('xpath=//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="Type"]');
  // Column Action
  await app.assertVisible('xpath=//div[contains(concat(" ",@class," ")," ag-header-cell ")][normalize-space()="Action"]');
  // Mobile Setup: Serial Wise
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="Mobile Setup"]][.//div[normalize-space()="Serial Wise"]]');
  // Mobile Variants: Parameter Wise
  await app.assertVisible('xpath=//div[@role="row"][.//div[normalize-space()="Mobile Variants"]][.//div[normalize-space()="Parameter Wise"]]');
  await app.screenshot('TC_MCAU_036');
  await app.cleanup(async () => {
    await app.press('Escape');
  });
});
