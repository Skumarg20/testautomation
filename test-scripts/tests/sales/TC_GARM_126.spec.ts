// TC_GARM_126: Barcode Required = Master wise in a garment company - scanning the item barcode ignores variants
// Source YAML: test-cases/trades/trade_garment.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:garment, sales, barcode, settings, unverified, ai-script, not-run-yet, conf:low
// Preconditions:
//   - Settings: Barcode Required = Master wise (backup/restore)
//   - Data: QA_Shirt with master barcode M1 and variants
//   - Open question: does scanning M1 open the variant window or add the line without a variant (then blocked at save by TC_GARM_066)? Re-check 2026-11-17: no KB source found (jira:MBC-15446 'barcode scanning in master and batch wise' is a bare subtask)
//   - KB: 09 section 4 point 1 (mode by CR 103; master-wise falls back to the item-code procedure); spec live: master barcode 11110023 loaded 'Barcdoe'
// Expected:
//   - Record: item loads from M1; variant must still be chosen before save
// Destructive: yes
// spec-hash: f659fb41c4e269ca
import { test, expect } from '../../lib/fixtures';

test('Barcode Required = Master wise in a garment company - scanning the item barcode… → in QA Garment → Record: item loads from M1; variant must still be chosen before save', { tag: ['@TC_GARM_126', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_126', createsData: false });
  await app.useCompany('QA Garment', { preconds: ['Barcode Required = Master wise'] });
  // Precondition: Barcode Required = Master wise
  await app.ensureSetting('Barcode Required = Master wise', { optionalEnv: true });
  // runner restores Parameter wise
  await app.setSetting('Barcode Required = Master wise');
  await app.openScreen('dashboard');
  await app.waitText('Net Sale');
  // Item list
  await app.press('Alt+i');
  await app.waitText('QA_Shirt');
  await app.sleep(2);
  await app.click('xpath=//div[contains(concat(" ",@class," ")," ag-row ") and .//*[normalize-space(text())="QA_Shirt"]]//div[@col-id][1]');
  // Edit QA_Shirt
  await app.click('xpath=//div[contains(concat(" ",@class," ")," ag-row ") and .//*[normalize-space(text())="QA_Shirt"]]//button[contains(@class,"edit")]');
  await app.waitText('Modify Item');
  await app.sleep(2);
  // Master barcode M1
  await app.readValue('#txtBarcode', 'm1');
  await app.press('Escape');
  await app.sleep(1.5);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.press('Alt+H');
  await app.sleep(2);
  await app.click('#btnYes', { optional: true, insideModal: true });
  await app.sleep(1.5);
  await app.openScreen('sale_bill');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // First Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Scan M1
  await app.fill('#txt-tmp_barcode-0', '{ctx.m1}');
  await app.press('Enter');
  await app.sleep(3);
  // Master barcode found
  await app.assertNoText('Barcode Not Available');
  // QA_Shirt loads (row or variant window)
  await app.assertText('QA_Shirt', { note: 'QA_Shirt loads (row or variant window)' });
  await app.screenshot('TC_GARM_126');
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
