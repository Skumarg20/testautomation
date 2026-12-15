// TC_COTH_148: Ctrl+F2 opens Payment and Alt+B opens Cash and Bank Book
// Source YAML: test-cases/trades/common_other_e2e.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: accounting   Priority: p2
// Tags: trade:all, keyboard, shortcut, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - KB: careportal:304692
// Expected:
//   - Ctrl+F2 opens the Payment voucher screen; Alt+B opens Cash and Bank Book
// Destructive: yes
// spec-hash: 9f35888fd062b446
import { test, expect } from '../../lib/fixtures';

test('Ctrl+F2 opens Payment and Alt+B opens Cash and Bank Book → in QA Billing General → Ctrl+F2 opens the Payment voucher screen; Alt+B opens Cash and Bank B…', { tag: ['@TC_COTH_148', '@p2', '@accounting'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_148', createsData: false });
  await app.useCompany('QA Billing General');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.waitText('Net Sale');
  // Empty dashboard area, no field focus
  await app.clickText('Net Sale');
  // Ctrl+F2
  await app.press('Control+F2');
  // Payment voucher opens
  await app.waitText('Payment Voucher');
  await app.screenshot('TC_COTH_148_pay');
  await app.press('Escape');
  await app.sleep(1.5);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.clickText('Net Sale');
  // Alt+B
  await app.press('Alt+b');
  // Cash and Bank Book opens
  await app.waitText('Cash Bank Book');
  await app.screenshot('TC_COTH_148_cb');
  await app.press('Escape');
  await app.cleanup(async () => {
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a new empty form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
