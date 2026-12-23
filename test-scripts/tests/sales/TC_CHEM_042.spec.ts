// TC_CHEM_042: Batch barcode scan with one non-expired batch fills the batch directly
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p2
// Tags: trade:pharma, batch, barcode, ai-script, not-run-yet, conf:medium
// Preconditions:
//   - Settings: Barcode Required = Batch wise (crawl: Pharma company)
//   - Data: item with one non-expired batch carrying barcode QA8900001
//   - Manual steps: Sale > Bill -> Create -> party -> scan QA8900001 in the item cell
//   - KB: 14-cross-feature-interactions.md INT-09 ('profile 1 with one non-expired batch -> auto-fill and focus')
// Expected:
//   - Item and batch filled without the batch window; focus on quantity
// Destructive: yes
// spec-hash: af4001acb81e3b55
import { test, expect } from '../../lib/fixtures';

// 16-Dec-2026 sheet-step conversion: NOT converted (no known way to give a batch a barcode; QA8900001 batch does not exist). This old AI script (never run) is kept but
// switched off so it can never run by mistake; see artifacts/convert/REPORT.md.
test.fixme(true, 'no known way to give a batch a barcode; QA8900001 batch does not exist');

test('Batch barcode scan with one non-expired batch fills the batch directly → in QA Chemist → set Barcode Required = Batch wise → Item and batch filled without the batch window; focus on quantity', { tag: ['@TC_CHEM_042', '@p2', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_042', createsData: false });
  await app.useCompany('QA Chemist', { preconds: ['Barcode Required = Batch wise'] });
  // Precondition: Barcode Required = Batch wise
  await app.ensureSetting('Barcode Required = Batch wise', { optionalEnv: true, note: 'Precondition: Barcode Required = Batch wise' });
  // runner restores
  await app.setSetting('Barcode Required = Batch wise');
  await app.openScreen('sale_bill');
  // Bill Date (closes Set Transaction Preferences)
  await app.click('xpath=//input[contains(@class,"mydate")]');
  await app.press('Enter');
  await app.sleep(3);
  // First Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  // Scan the batch barcode of QA_Item_GST12 batch QAB3
  await app.fill('#txt-tmp_barcode-0', '21110003', { note: 'Scan the batch barcode of QA_Item_GST12 batch QAB3' });
  await app.press('Enter');
  await app.sleep(2);
  // No batch window
  await app.assertNoText('Closing Qty.', { note: 'No batch window' });
  // Item and batch filled directly
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="batchLinkID" and contains(.,"QAB3")]', { note: 'Item and batch filled directly' });
  await app.assertVisible('xpath=//div[@row-index="0"]//div[@col-id="itemLinkID" and contains(.,"QA_Item_GST12")]');
  // Cursor on Qty
  await app.assertVisible('#txt-unitToEnteredValue-0:focus, #txt-quantity-0:focus');
  await app.screenshot('TC_CHEM_042');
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
