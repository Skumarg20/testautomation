// TC_MSTR_156: Code length
// Source YAML: test-cases/library/masters.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: masters   Priority: p2
// Tags: imported, boundary, trade:all, app_defect
// Preconditions:
//   - Source: ai-projects e2e/scenarios/unit-uqc-hsn-rate-masters.md HS-03 (KB #27613ae1; CODE schema#c660f768, #63df901e)
//   - Group: HSN / SAC master
// Expected:
//   - Codes "can be of any digit such as 2,4,6,8"; DB hsn varchar(10), hsnname varchar(25)
// Known issue: yes
// Destructive: yes
// spec-hash: 9a58fda1fa04c0ed
import { test, expect } from '../../lib/fixtures';

test('Code length → in QA GST Pharma Distribution → go to /mstr/hsn → save → pick QA_HSN → Codes "can be of any digit such as 2,4,6,8"; DB hsn varchar(10), hsnn…', { tag: ['@TC_MSTR_156', '@p2', '@masters'] }, async ({ app }) => {
  app.meta({ id: 'TC_MSTR_156', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA GST Pharma Distribution');
  // Master > Inventory Master > HSN/SAC
  await app.goto('/mstr/hsn');
  await app.waitText('HSN/SAC List');
  // Create (F2)
  await app.press('F2');
  await app.waitText('Create HSN/SAC');
  await app.click('#inphsncode', { insideModal: true });
  // Type a 10-digit code
  await app.press('1');
  await app.press('2');
  await app.press('3');
  await app.press('4');
  await app.press('5');
  await app.press('6');
  await app.press('7');
  await app.press('8');
  await app.press('9');
  await app.press('0');
  // Field keeps 8 digits (maxlength 8)
  await app.assertValue('#inphsncode', '12345678');
  await app.press('Control+A');
  // 4-digit code 3004
  await app.press('3');
  await app.press('0');
  await app.press('0');
  await app.press('4');
  await app.click('#inphsnname', { insideModal: true });
  // Name QA_HSN_4
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('H');
  await app.press('S');
  await app.press('N');
  await app.press('_');
  await app.press('4');
  // Save
  await app.press('F10');
  await app.sleep(3);
  // Create again
  await app.press('F2');
  await app.waitText('Create HSN/SAC');
  await app.click('#inphsncode', { insideModal: true });
  await app.press('Control+A');
  // 2-digit code 30
  await app.press('3');
  await app.press('0');
  await app.click('#inphsnname', { insideModal: true });
  // Name QA_HSN_2
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('H');
  await app.press('S');
  await app.press('N');
  await app.press('_');
  await app.press('2');
  // Save
  await app.press('F10');
  await app.sleep(3);
  await app.screenshot('TC_MSTR_156');
  await app.press('Escape');
  await app.sleep(1.5);
  // Search QA_HSN
  await app.fill('input[placeholder="Search here.."]', 'QA_HSN');
  await app.sleep(2.5);
  // 4-digit code saved
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")]//div[@col-id][normalize-space()="3004"]');
  // KB: a 2-digit code can also be saved
  await app.assertVisible('xpath=//div[contains(@class,"ag-row")]//div[@col-id][normalize-space()="30"]');
});
