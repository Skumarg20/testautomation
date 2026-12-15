// TC_GARM_127: Barcode Required = Batch wise in a garment company - variant barcode no longer found
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:garment, sales, barcode, settings, unverified, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Barcode Required = Batch wise (live GANE29 value)
//   - Data: variant barcode B1
//   - Open question (re-check 2026-11-17): no KB rule for variant barcodes under Batch wise; careportal:303480 only shows how to select Batch Wise, Generate_Barcode_v1.0.docx#1.6 covers batch barcodes
//   - KB: spec barcode-generation-scanning.md (live: seeded batch barcode 11110005 gave 'Barcode Not Available' while Batch wise); 09 section 4 point 1
// Expected:
//   - Record: B1 gives 'Barcode Not Available' unless the batch barcode matches; switching back to Parameter wise makes B1 load
// Destructive: yes
// spec-hash: 20503b7fac0a76b4
import { test, expect } from '../../lib/fixtures';

test('Barcode Required = Batch wise in a garment company - variant barcode no longer… → in QA Garment → Record: B1 gives \'Barcode Not Available\' unless the batch barcode mat…', { tag: ['@TC_GARM_127', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_127', createsData: true });
  await app.useCompany('QA Garment', { preconds: ['Barcode Required = Batch wise'] });
  // Precondition: Barcode Required = Batch wise
  await app.ensureSetting('Barcode Required = Batch wise', { optionalEnv: true, note: 'Precondition: Barcode Required = Batch wise' });
  // runner restores Parameter wise
  await app.setSetting('Barcode Required = Batch wise');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.openScreen('sale_bill');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // First Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  await app.fill('#txt-tmp_barcode-0', '11110001');
  await app.press('Enter');
  await app.sleep(3);
  await app.waitText('Barcode Not Available');
  await app.screenshot('TC_GARM_127_batch');
  await app.clickText('OK', { insideModal: true });
  await app.sleep(1.5);
  await app.assertNotVisible('xpath=//div[@row-index="0"][.//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]]');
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
  await app.setSetting('Barcode Required = Parameter wise');
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.openScreen('sale_bill');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // First Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  await app.fill('#txt-tmp_barcode-0', '11110001');
  await app.press('Enter');
  await app.sleep(3);
  // Commit the variant window if it opened
  await app.press('F10', { optional: true, note: 'Commit the variant window if it opened' });
  await app.sleep(2);
  // Row 1 = QA_Shirt
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and normalize-space()="QA_Shirt"]');
  // Parameter info shows the variant barcode
  await app.assertText('11110001', { note: 'Parameter info shows the variant barcode' });
  await app.screenshot('TC_GARM_127_param');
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
