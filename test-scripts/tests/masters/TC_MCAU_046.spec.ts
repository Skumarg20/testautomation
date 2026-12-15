// TC_MCAU_046: Opening stock of a serial item asks for serials and rejects a serial already in stock
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p1
// Tags: trade:mobile, trade:computer, masters, negative, unverified, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Data: serial item with serial 'IMEI-OPEN-001' already in opening stock
//   - Manual steps: Item > opening stock -> add qty 1 -> enter serial 'IMEI-OPEN-001'
//   - Open question: message text in the opening window. Re-check 2026-11-17: code only - the purchase serial window refuses with 'Duplicate Serial' (or 'Error In Application') after the duplicate-serial check (shared-child-components.md section 3); no source for the opening window
//   - KB: api GET BillPurchase/CheckDplicateParaSerialNumberItemwise is called from ItemBatchComponent and PurchaseSerialnowiseInvetoryComponents (reads Itemparameteropeningstock)
// Expected:
//   - Duplicate serial is refused; the opening is not saved with the duplicate
// Destructive: yes
// spec-hash: 37048a1cbdf243bd
import { test, expect } from '../../lib/fixtures';

test('Opening stock of a serial item asks for serials and rejects a serial already in… → in QA Mobile Trade → open Dashboard → Duplicate serial is refused; the opening is not saved with the duplic…', { tag: ['@TC_MCAU_046', '@p1', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MCAU_046', createsData: false });
  await app.useCompany('QA Mobile Trade');
  await app.openScreen('dashboard');
  await app.waitText('Net Sale');
  await app.openScreen('opening_stock');
  await app.sleep(2);
  await app.click('xpath=//*[normalize-space(text())="Main Store"]');
  await app.press('Enter');
  await app.waitText('QA_Item_IMEI_OP');
  await app.click('xpath=//*[normalize-space(text())="QA_Item_IMEI_OP"]');
  await app.press('Enter');
  await app.waitText('Generate Auto Item Serial Numbers');
  await app.sleep(1);
  // A serial already in opening stock
  await app.readValue('xpath=(//div[@role="row"]//div[@col-id="paramPredefineConfig1"])[1]', 'ser', { note: 'A serial already in opening stock' });
  await app.fill('#qty', '1', { insideModal: true });
  // Same serial again
  await app.fill('#startAutoNo', '{ctx.ser}', { insideModal: true });
  await app.click('#save', { insideModal: true });
  await app.sleep(2);
  await app.screenshot('TC_MCAU_046');
  // Duplicate refused
  await app.assertText('Duplicate Serial');
  await app.click('#btnOk', { optional: true, insideModal: true });
  await app.assertVisible('xpath=(//div[@role="row"][.//div[@col-id="paramPredefineConfig1" and normalize-space()="{ctx.ser}"]])[1]');
  // Still only one
  await app.assertNotVisible('xpath=(//div[@role="row"][.//div[@col-id="paramPredefineConfig1" and normalize-space()="{ctx.ser}"]])[2]');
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
