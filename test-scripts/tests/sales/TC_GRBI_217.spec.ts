// TC_GRBI_217: Bill Conversion for a customer id with no lines shows 'Customer Id <id> not found!'
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:grocery, trade:billing, counter-sale, negative, validation, ai-script, not-run-yet, conf:high
// Preconditions:
//   - Settings: Control Room > Counter Sale = Yes
//   - Data: counter sale lines only for customer 1
//   - Manual steps: Counter Sale -> Convert to Bill -> customer id 7 -> F10
//   - KB: pos-counter-sale.md 7.2 (none -> 'Customer Id <id> not found!', billconvertion.component.ts:66-91; fromCustId required, maxLength 4)
// Expected:
//   - Message 'Customer Id 7 not found!' and no Sale Bill opens
// Destructive: yes
// spec-hash: 330f124a369abae4
import { test, expect } from '../../lib/fixtures';

test('Bill Conversion for a customer id with no lines shows \'Customer Id <id> not fou… → in QA Grocery → set Counter Sale = Yes → save → Message \'Customer Id 7 not found!\' and no Sale Bill opens', { tag: ['@TC_GRBI_217', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_217', createsData: true });
  await app.useCompany('QA Grocery', { preconds: ['Counter Sale = Yes'] });
  // Precondition: Counter Sale = Yes
  await app.ensureSetting('Counter Sale = Yes', { optionalEnv: true });
  // runner restores
  await app.setSetting('Counter Sale = Yes');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  // Counter Sale
  await app.press('Alt+A');
  await app.waitText('Counter Sale [Multi Customers]');
  await app.sleep(3);
  // Convert To Bill
  await app.press('F10');
  await app.waitText('Bill Conversion');
  // Customer id 7
  await app.fill('#fromCustId', '7', { insideModal: true });
  await app.click('#btn-Save', { insideModal: true });
  await app.waitText('Customer Id 7 not found!');
  await app.screenshot('TC_GRBI_217');
  await app.sleep(2);
  // No Sale Bill opens
  await app.assertNoText('Sale Bill 1');
  await app.press('Escape');
  await app.cleanup(async () => {
    // Leave the bill / popup
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // Exit without saving, when asked
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Escape', { optional: true });
    await app.sleep(1.5);
    // Close button of the bill, if still open
    await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { optional: true, insideModal: true });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
