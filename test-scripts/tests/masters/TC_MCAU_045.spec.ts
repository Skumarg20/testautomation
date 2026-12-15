// TC_MCAU_045: Item Groups picker opens with Spacebar and lists Multi Groups
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p3
// Tags: trade:mobile, trade:computer, trade:automobile, masters, keyboard, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Manual steps: Item (+) -> focus 'Groups' -> press Spacebar
//   - KB: careportal:307993 ('In Groups option, the user will press SpaceBar key... A Groups window will appear')
// Expected:
//   - A 'Groups' window opens listing the company's Multi Groups; Enter selects one
// Destructive: yes
// spec-hash: 03f48e9dc1707e4e
import { test, expect } from '../../lib/fixtures';

test('Item Groups picker opens with Spacebar and lists Multi Groups → in QA Mobile Trade → A \'Groups\' window opens listing the company\'s Multi Groups; Enter sel…', { tag: ['@TC_MCAU_045', '@p3', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_045', createsData: false });
  await app.useCompany('QA Mobile Trade');
  await app.press('Alt+h');
  await app.sleep(2);
  // Item list
  await app.press('Alt+i');
  await app.waitText('Item List');
  // Create/F2
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(3);
  // Groups field
  await app.click('#Groupname');
  await app.sleep(1);
  // Spacebar opens Groups
  await app.press('Space');
  await app.waitText('Groups');
  await app.sleep(2);
  // (YAML value, not used by assert_visible: Mobile Setup listed)
  await app.assertVisible('xpath=//ngb-modal-window//*[normalize-space()="Mobile Setup"]');
  await app.screenshot('TC_MCAU_045');
  // (YAML value, not used by click: Highlight Mobile Setup)
  await app.click('xpath=//ngb-modal-window//*[normalize-space()="Mobile Setup"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(2);
  await app.assertValue('#Groupname', 'Mobile Setup');
  await app.cleanup(async () => {
    await app.press('Escape');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+h');
  });
});
