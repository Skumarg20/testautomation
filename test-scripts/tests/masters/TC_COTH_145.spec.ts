// TC_COTH_145: Alt+L opens the Ledger list and Alt+I the Item list
// Source YAML: test-cases/trades/common_other_e2e.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: trade:all, keyboard, shortcut, ai-script, not-run-yet, conf:high
// Preconditions:
//   - KB: careportal:304692
// Expected:
//   - Alt+L shows the Ledger list; Alt+I shows the Item list
// Destructive: yes
// spec-hash: c9b60b13a809cc74
import { test, expect } from '../../lib/fixtures';

test('Alt+L opens the Ledger list and Alt+I the Item list → in QA Billing General → Alt+L shows the Ledger list; Alt+I shows the Item list', { tag: ['@TC_COTH_145', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_145', createsData: false });
  await app.useCompany('QA Billing General');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.press('Alt+L');
  // Ledger list
  await app.waitText('Ledger Master');
  await app.screenshot('TC_COTH_145_L');
  await app.press('Escape');
  await app.sleep(2);
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(3);
  await app.press('Alt+I');
  // Item list
  await app.waitText('Item List');
  await app.screenshot('TC_COTH_145_I');
  await app.press('Escape');
  await app.sleep(2);
  await app.cleanup(async () => {
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(3);
  });
});
