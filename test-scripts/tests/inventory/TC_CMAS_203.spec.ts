// TC_CMAS_203: Add opening stock from Master > Opening Balance > Stock by store
// Source YAML: test-cases/trades/common_masters_admin.yaml (draft case, no steps; this spec was written by hand from the sources below)
// Module: inventory   Priority: p1   Category: CORE
// Tags: trade:all, positive, hand-written, not-run-yet
// Preconditions:
//   - Manual steps: Master > Opening Balance > Stock -> Store List -> Main Store -> Enter -> QA_ item -> Enter -> opening qty 10 (batch fields when batch-wise) -> Save
//   - KB: careportal:309505, careportal:307769
//   - Item: QA_Item_IMEI_OP (serial item; its opening window is the recorded one). Serial start QA203-{now}-1 is new each run
//   - "stock report agrees" is not checked separately (Item list stock of a serial item not recorded)
// Expected:
//   - Stock of the selected store shows 10 for the item; stock report agrees
// Sources: TC_MCAU_047 (passed: opening_stock screen, Main Store, OpeningQty column, Generate Auto Item Serial Numbers #qty / #startAutoNo / #save, F10 Save); careportal:309505, 307769
import { test, expect } from '../../lib/fixtures';

test('Opening stock by store → QA Mobile Trade → Master > Opening Balance > Stock → Main Store → read QA_Item_IMEI_OP opening qty → Enter → 10 serials (Generate Auto Item Serial Numbers) → F10 Save → opening qty of the store = before + 10', { tag: ['@TC_CMAS_203', '@p1', '@inventory'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_203', createsData: true });
  await app.useCompany('QA Mobile Trade');
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  await app.openScreen('opening_stock', { note: 'Master > Opening Balance > Stock (Store List)' });
  await app.sleep(2);
  await app.click('xpath=//*[normalize-space(text())="Main Store"]');
  await app.press('Enter');
  await app.waitText('QA_Item_IMEI_OP');
  await app.sleep(2);
  await app.readValue('xpath=//div[@role="row"][.//*[normalize-space(text())="QA_Item_IMEI_OP"]]//div[@col-id="OpeningQty"]', 'op0');
  await app.click('xpath=//*[normalize-space(text())="QA_Item_IMEI_OP"]');
  await app.press('Enter');
  await app.waitText('Generate Auto Item Serial Numbers');
  await app.sleep(1);
  // Opening qty 10
  await app.fill('#qty', '10', { insideModal: true });
  await app.fill('#startAutoNo', 'QA203-{now}-1', { insideModal: true });
  await app.click('#save', { insideModal: true });
  await app.sleep(2);
  await app.click('xpath=//button[contains(normalize-space(),"Save") and contains(.,"F10")]');
  await app.sleep(3);
  await app.goto('/dashboard');
  await app.waitText('Net Sale');
  await app.openScreen('opening_stock');
  await app.sleep(2);
  await app.click('xpath=//*[normalize-space(text())="Main Store"]');
  await app.press('Enter');
  await app.waitText('QA_Item_IMEI_OP');
  await app.sleep(2);
  await app.readValue('xpath=//div[@role="row"][.//*[normalize-space(text())="QA_Item_IMEI_OP"]]//div[@col-id="OpeningQty"]', 'op1');
  // Main Store opening = before + 10
  await app.assertSame('{ctx.op0} + 10', '{ctx.op1}');
  await app.screenshot('TC_CMAS_203');
  await app.cleanup(async () => {
    await app.goto('/dashboard');
  });
});
