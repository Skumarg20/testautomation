// TC_CSAL_114: Converting an unknown counter-sale customer id shows 'Customer Id <id> not found!'
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, counter-sale, negative, passed
// Preconditions:
//   - Manual steps: Counter Sale -> Convert to Bill -> customer id 99 (none exists)
//   - KB: pos-counter-sale.md 7.2 (BillConvertion: max length 4, required)
//   - Control Room 'Counter Sale' = Yes (QA Grocery default No; with No, Alt+A does nothing here). Steps set Yes and put No back.
// Expected:
//   - Message 'Customer Id 99 not found!'; nothing is converted; id longer than 4 digits cannot be typed
// Destructive: yes
// spec-hash: cfaee4a6e70f6d97
import { test, expect } from '../../lib/fixtures';

test('Converting an unknown counter-sale customer id shows \'Customer Id <id> not foun… → in QA Grocery → set Counter Sale = Yes → save → Message \'Customer Id 99 not found!\'; nothing is converted; id longer…', { tag: ['@TC_CSAL_114', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_114', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Grocery');
  // Counter Sale on (QA Grocery default No)
  await app.setSetting('Counter Sale = Yes');
  await app.press('Alt+h');
  await app.sleep(3);
  // Counter Sale (Alt+A)
  await app.press('Alt+A');
  await app.waitText('Counter Sale [Multi Customers]');
  await app.sleep(3);
  // Convert To Bill
  await app.press('F10');
  await app.waitText('Bill Conversion');
  // Customer id 99 (no such customer)
  await app.fill('#fromCustId', '99', { insideModal: true });
  await app.click('#btn-Save', { insideModal: true });
  // Message
  await app.waitText('Customer Id 99 not found!');
  await app.screenshot('TC_CSAL_114');
  await app.sleep(2);
  // Nothing converted (no sale bill opened)
  await app.assertNoText('Sale Bill 1');
  // Try a 5-digit id
  await app.fill('#fromCustId', '12345', { insideModal: true });
  // Only 4 digits can be typed
  await app.assertValue('#fromCustId', '1234');
  await app.press('Escape');
  await app.sleep(2);
  await app.press('Alt+h');
  await app.sleep(3);
  // Put the setting back
  await app.setSetting('Counter Sale = No');
});
