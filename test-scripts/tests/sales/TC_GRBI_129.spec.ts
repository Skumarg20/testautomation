// TC_GRBI_129: Sale Bill: unknown barcode shows '<Barcode> Not Available' and clears the barcode cell
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: sales   Priority: p1
// Tags: trade:grocery, trade:billing, barcode, negative, passed
// Preconditions:
//   - Settings: Barcode Required = Master wise
//   - Manual steps: Sale > Bill > Create -> scan '999999999999' (not on any item/batch)
//   - KB: 09-inventory-barcode-batch-serial.md K13 (sale: status != 1 -> clears tmp_barcode and alerts barcodeCaption + ' Not Available', Common.service.ts:3281-3292)
//   - The steps set Barcode Required = Master wise and put it back to No (as found); the bill is closed without saving
// Expected:
//   - Alert '<barcode caption> Not Available'
//   - Barcode cell is cleared; no row added
// Destructive: yes
// spec-hash: 49effce8c54f8c9a
import { test, expect } from '../../lib/fixtures';

test('Sale Bill: unknown barcode shows \'<Barcode> Not Available\' and clears the barco… → in QA Billing General → set Barcode Required = Master wise → Alert \'<barcode caption> Not Available\'', { tag: ['@TC_GRBI_129', '@p1', '@sales'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_129', verifiedOn: '2026-11-20', createsData: false });
  await app.useCompany('QA Billing General', { preconds: ['Barcode Required = Master wise'] });
  // Precondition: Barcode Required = Master wise
  await app.ensureSetting('Barcode Required = Master wise', { optionalEnv: true });
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.setSetting('Barcode Required = Master wise');
  await app.press('Alt+H');
  await app.sleep(2);
  // Transaction data will be loss? Yes (only when a new empty form is open)
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  // New sale bill
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(4);
  // Barcode cell
  await app.click('xpath=//div[@row-index="0"]//div[@col-id="tmp_barcode"]');
  await app.sleep(1.5);
  await app.press('9', { target: '#txt-tmp_barcode-0' });
  await app.press('9', { target: '#txt-tmp_barcode-0' });
  await app.press('9', { target: '#txt-tmp_barcode-0' });
  await app.press('9', { target: '#txt-tmp_barcode-0' });
  await app.press('9', { target: '#txt-tmp_barcode-0' });
  await app.press('9', { target: '#txt-tmp_barcode-0' });
  await app.press('9', { target: '#txt-tmp_barcode-0' });
  await app.press('9', { target: '#txt-tmp_barcode-0' });
  await app.press('9', { target: '#txt-tmp_barcode-0' });
  await app.press('9', { target: '#txt-tmp_barcode-0' });
  await app.press('9', { target: '#txt-tmp_barcode-0' });
  await app.press('9', { target: '#txt-tmp_barcode-0' });
  await app.assertValue('#txt-tmp_barcode-0', '999999999999');
  // Scan an unknown barcode
  await app.press('Enter', { target: '#txt-tmp_barcode-0' });
  // Alert: <barcode caption> Not Available
  await app.waitText('Barcode Not Available');
  await app.screenshot('TC_GRBI_129');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="OK"]', { insideModal: true });
  await app.sleep(2.5);
  // Barcode cell cleared
  await app.assertValue('#txt-tmp_barcode-0', '');
  // No row added
  await app.assertText('Total : 0 Product');
  // Close
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]');
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
  await app.sleep(2);
  await app.cleanup(async () => {
    // Close
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a new empty form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
    // Put Barcode Required back to No (as found)
    await app.setSetting('Barcode Required = No');
    await app.press('Alt+H');
    await app.sleep(2);
    // Transaction data will be loss? Yes (only when a new empty form is open)
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true });
    await app.sleep(2);
  });
});
