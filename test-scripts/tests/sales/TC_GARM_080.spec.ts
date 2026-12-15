// TC_GARM_080: Parameter-wise scheme discount applies only to the variant whose barcode is in the scheme
// Source YAML: test-cases/trades/trade_garment.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Data: scheme 'QA_SchParam' type Barcode/Parameter wise Discount, criteria Barcode = S/Black's barcode, Discount 10%
//   - Manual steps: sale QA_Shirt S/Black x1 (500) + M/Red x1 (600)
//   - KB: Scheme.businesslogic.ts SchemeParameterDiscount :1564-1602 (for ParameterWise, discount only where res.barcodeOrSerialName includes element.BarCode)
// Expected:
//   - S/Black discount 50.00, M/Red no scheme discount; taxable 1050.00
// Sources: Scheme.businesslogic.ts SchemeParameterDiscount (from the case); backend/config/qa_data.json (variants), TC_GARM_086
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Parameter-wise scheme discount → QA Garment → scheme QA_SchParam Barcode = 11110001 (S/Black) 10% → sale 11110001 x1 + 11110002 x1 → S/Black discount 10%, M/Red none', { tag: ['@TC_GARM_080', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'Scheme QA_SchParam (Barcode/Parameter wise Discount) does not exist and the Scheme Master and Load Scheme controls were never recorded; variant rates of 11110001/11110002 are not the 500/600 of the case, so the taxable value cannot be computed');
  app.meta({ id: 'TC_GARM_080', createsData: false });
  // Open the QA test company QA Garment (the library puts it back to its baseline first)
  await app.useCompany('QA Garment');
  // Control Room: Sales Promotions = Yes for this test (Garment default Yes; schemes apply; put back after it)
  await app.ensureSetting('Sales Promotions = Yes');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Alt+N: new Sale Bill (Cash Account)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(2);
  // Not established (see the fixme reason):
  //   scan 11110001 and 11110002 in the Barcode cell (TC_GARM_086)
  //   S/Black line discount = 10 % of its rate, M/Red line no scheme discount
  await app.cleanup(async () => {
    await app.press('Escape', { optional: true });
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Escape', { optional: true });
    await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true });
    await app.click('#btnYes', { optional: true, insideModal: true });
    await app.press('Alt+h');
    await app.click('#btnYes', { optional: true, insideModal: true });
  });
});
