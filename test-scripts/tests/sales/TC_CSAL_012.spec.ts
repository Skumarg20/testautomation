// TC_CSAL_012: With more than one Sale Bill series a series selection window opens on a new bill
// Source YAML: test-cases/trades/common_sale.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:all, settings, multi-series, passed
// Preconditions:
//   - Settings: Control Room > Multi Series = Yes; two series configured for Sale Bill (QA_SER1, QA_SER2)
//   - Manual steps: Sale > Bill > Create -> Enter on date
//   - KB: glossary 'series / multi-series' (several series -> GetBillNoForWeb returns empty BillNo, client prompts); careportal:296656
//   - Settings: Multi Series = Yes (the steps set it)
//   - Data: Sale Bill series QA_SER1 (prefix QSA) and QA_SER2 (prefix QSB), max length 7
// Expected:
//   - A series selection window lists QA_SER1 and QA_SER2
//   - After picking a series the bill number is generated in that series' format
// Destructive: yes
// spec-hash: 88c297841cc09aa5
import { test, expect } from '../../lib/fixtures';

test('With more than one Sale Bill series a series selection window opens on a new bi… → in QA Pharma Distribution → set Multi Series = Yes → A series selection window lists QA_SER1 and QA_SER2', { tag: ['@TC_CSAL_012', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_012', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Multi Series = Yes'] });
  // Precondition: Multi Series = Yes
  await app.ensureSetting('Multi Series = Yes', { optionalEnv: true });
  await app.setSetting('Multi Series = Yes');
  await app.openScreen('sale_bill');
  await app.sleep(3);
  // Enter on the date
  await app.press('Enter');
  // Series selection window opens
  await app.waitText('Select Series');
  // QA_SER1 listed (format QSA0000)
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="Name" and normalize-space()="QA_SER1"]]//div[@col-id="DefaultSeries"][normalize-space()="QSA0000"]');
  // QA_SER2 listed (format QSB0000)
  await app.assertVisible('xpath=//ngb-modal-window//div[@role="row"][.//div[@col-id="Name" and normalize-space()="QA_SER2"]]//div[@col-id="DefaultSeries"][normalize-space()="QSB0000"]');
  await app.screenshot('TC_CSAL_012_series');
  // Pick QA_SER2
  await app.click('xpath=//ngb-modal-window//div[@col-id="Name"][normalize-space()="QA_SER2"]', { insideModal: true, note: 'Pick QA_SER2' });
  await app.press('Enter');
  // Then the party list
  await app.waitText('Select Party');
  // Bill No. in QA_SER2 format (first bill of the series; the steps never save in it)
  await app.assertValue('[formcontrolname="entryNo"]', 'QSB0001');
  await app.screenshot('TC_CSAL_012');
  // Close the party list
  await app.press('Escape');
  await app.sleep(1.5);
  // Close the empty bill (no question asked)
  await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { insideModal: true });
  await app.sleep(3);
  // Bill closed
  await app.assertNotVisible('[formcontrolname="ledgerName"]');
});
