// TC_SALE_258: Check Multi Series Billing All Cases Include Group Wise,Agency Wise etc.
// Source YAML: test-cases/library/sales.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: imported, trade:all, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/manual-sale-purchase.md SC-082 (Sale checklist row 82)
//   - Group: General
//   - Needs: any trade
//   - Settings: Multi Series = Yes (the steps set it)
//   - Data: Sale Bill series QA_SER1 (prefix QSA, max length 7) and QA_SER2 (prefix QSB)
// Expected:
//   - A new sale bill asks the series (Select Series) when Multi Series = Yes
//   - A bill saved in a series gets that series number (prefix + running number) and the next bill continues the series
//   - The saved bill is listed with its series number
// Destructive: yes
// spec-hash: 3a85eb88550b0ef7
import { test, expect } from '../../lib/fixtures';

test('Check Multi Series Billing All Cases Include Group Wise,Agency Wise etc. → in QA Pharma Distribution → set Multi Series = Yes → A new sale bill asks the series (Select Series) when Multi Series = Y…', { tag: ['@TC_SALE_258', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_SALE_258', verifiedOn: '2026-11-18', createsData: true });
  await app.useCompany('QA Pharma Distribution', { preconds: ['Multi Series = Yes'] });
  // Precondition: Multi Series = Yes
  await app.ensureSetting('Multi Series = Yes', { optionalEnv: true });
  await app.setSetting('Multi Series = Yes');
  await app.openScreen('sale_bill');
  await app.sleep(3);
  // Enter on the date
  await app.press('Enter');
  // Series selection window
  await app.waitText('Select Series');
  // Pick QA_SER1
  await app.click('xpath=//ngb-modal-window//div[@col-id="Name"][normalize-space()="QA_SER1"]', { insideModal: true, note: 'Pick QA_SER1' });
  await app.press('Enter');
  await app.waitText('Select Party');
  // Next number of QA_SER1
  await app.readValue('[formcontrolname="entryNo"]', 'sno');
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Interstate"]', { insideModal: true });
  await app.press('Enter');
  await app.sleep(3);
  // Product cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"]');
  // Type the item
  await app.press('Q');
  await app.press('A');
  await app.press('_');
  await app.press('I');
  await app.press('t');
  await app.press('e');
  await app.press('m');
  await app.press('_');
  await app.press('G');
  await app.press('S');
  await app.press('T');
  await app.press('1');
  await app.press('2');
  await app.sleep(2);
  // Take the item
  await app.press('Enter');
  await app.waitText('Closing Qty.');
  // Batch QAB1
  await app.press('Enter', { note: 'Batch QAB1' });
  await app.assertVisible('#txt-quantity-0:focus');
  await app.press('Control+A');
  // Quantity 1
  await app.press('1');
  await app.press('Enter');
  await app.sleep(1);
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="DisplayAmount" and contains(.,"100.00")]');
  // Save
  await app.press('F10');
  await app.waitText('Mode Of Payment');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true });
  // Saved: print popup
  await app.waitText('Format');
  // Close print popup
  await app.click('xpath=//ngb-modal-window//button[contains(normalize-space(),"Close")]', { insideModal: true });
  await app.sleep(4);
  await app.screenshot('TC_SALE_258_saved');
  // Next bill opens in the same series
  await app.waitText('Select Party');
  // QA_SER1 continues with the next number
  await app.assertValue('[formcontrolname="entryNo"]', '{ctx.sno+1}');
  // Close the party list
  await app.press('Escape');
  await app.sleep(1.5);
  // Close the empty bill (no question asked)
  await app.click('xpath=//button[contains(normalize-space(),"Close")][not(ancestor::ngb-modal-window)]', { insideModal: true });
  await app.sleep(3);
  // Bill closed
  await app.assertNotVisible('[formcontrolname="ledgerName"]');
  // Sale bill list
  await app.press('Alt+M');
  await app.waitText('GST Invoice List');
  await app.sleep(5);
  // The saved bill is listed with its QA_SER1 number
  await app.assertText('{ctx.sno}');
  await app.screenshot('TC_SALE_258');
});
