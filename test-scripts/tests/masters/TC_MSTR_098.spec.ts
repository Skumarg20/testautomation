// TC_MSTR_098: Create an HSN/SAC code: Master > Inventory Master > HSN / SAC > Create, code + name, Save
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, positive, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/masters.md IM-03 (KB careportal_enriched_v5.csv#320937c5)
//   - Group: Item master (supporting master data)
// Expected:
//   - HSN is created and selectable on an item
// Destructive: yes
// spec-hash: b9ea264398f283ef
import { test, expect } from '../../lib/fixtures';

test('Create an HSN/SAC code: Master > Inventory Master > HSN / SAC > Create, code +… → in QA GST Mobile Trade → go to /mstr/hsn → save → pick QA_HSN_98 → HSN is created and selectable on an item', { tag: ['@TC_MSTR_098', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_098', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA GST Mobile Trade');
  // Master > Inventory Master > HSN / SAC
  await app.goto('/mstr/hsn');
  await app.waitText('HSN/SAC List');
  // Create (F2)
  await app.press('F2');
  await app.waitText('Create HSN/SAC');
  await app.click('#inphsncode', { insideModal: true });
  // Code 8517
  await app.press('8');
  await app.press('5');
  await app.press('1');
  await app.press('7');
  await app.press('Tab');
  await app.click('#inphsnname', { insideModal: true });
  // Name QA_HSN_98
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('H');
  await app.press('S');
  await app.press('N');
  await app.press('_');
  await app.press('9');
  await app.press('8');
  // Save
  await app.press('F10');
  await app.sleep(3);
  // Close the next empty Create HSN/SAC
  await app.press('Escape');
  await app.sleep(1.5);
  await app.fill('input[placeholder="Search here.."]', 'QA_HSN_98');
  await app.sleep(2.5);
  // HSN 8517 listed
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")]//div[normalize-space()="8517"]');
  await app.press('Alt+I');
  await app.waitText('Item List');
  // Create item
  await app.press('F2');
  await app.waitText('Create Item');
  await app.sleep(4);
  // Product name first (the form returns focus to Product)
  await app.fill('#txtProduct', 'QA_Tmp_HSN98');
  await app.sleep(4);
  await app.click('#unit');
  // Unit PCS
  await app.press('P');
  await app.press('C');
  await app.press('S');
  await app.sleep(2);
  await app.click('xpath=//*[@role="listbox"]//*[@role="option"][normalize-space()="PCS"]');
  await app.sleep(1.5);
  await app.click('#hsn');
  // HSN/SAC: type 8517
  await app.press('8');
  await app.press('5');
  await app.press('1');
  await app.press('7');
  await app.sleep(2.5);
  // 8517 offered on the item
  await app.assertVisible('xpath=//*[@role="listbox"]//*[@role="option"][contains(normalize-space(),"8517")]');
  await app.screenshot('TC_MSTR_098');
  await app.press('Escape');
  await app.press('Escape');
});
