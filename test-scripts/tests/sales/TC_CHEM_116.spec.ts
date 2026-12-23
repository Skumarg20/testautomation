// TC_CHEM_116: Tax on MRP (item mode 3): GST backed out of the MRP; bill discount does not lower the tax base
// Source YAML: test-cases/trades/trade_chemist_pharma.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Item Wise Tax Inclusive? = Yes (TaxType 1); item QA_MRP_TAX_ITEM with Tax on MRP = 3 'Tax on MRP(inc.)', GST 12%
//   - Data: batch MRP 112, sale rate 100, qty 1, bill discount 10%
//   - KB: transaction-flow.md 7ad (base = itemDataSet.mrp when taxOnMRPSale == 3 && TaxType == '1'; bill discount added back; modes 1 and 3 always inclusive; taxable = ((base - cess) x 100) / (100 + tax% + cess%)); 08-tax-expenses-and-roundoff.md CALC-TAX-04
// Expected:
//   - Tax computed on MRP 112 inclusive: taxable 100.00, GST 12.00, regardless of the 10% bill discount
// Sources: transaction-flow.md 7ad (from the case); TC_040, TC_CSAL_044 (bill discount box)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Tax on MRP item → Item Wise Tax Inclusive? = Yes → item Tax on MRP(inc.) GST 12% MRP 112 rate 100 → bill discount 10% → taxable 100.00 and GST 12.00 regardless of the discount', { tag: ['@TC_CHEM_116', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'No QA item has Calc. on Sale = Tax on MRP(inc.) (QA_MRP_TAX_ITEM does not exist) and the item-wise tax field of the item master was never recorded');
  app.meta({ id: 'TC_CHEM_116', createsData: false });
  // Open the QA test company QA GST Chemist (the library puts it back to its baseline first)
  await app.useCompany('QA GST Chemist');
  // Control Room: Item Wise Tax Inclusive? = Yes for this test (TaxType 1: the item decides the tax mode; put back after it)
  await app.ensureSetting('Item Wise Tax Inclusive? = Yes');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Alt+N: new Sale Bill
  await app.press('Alt+n');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Close the item list if it opened by itself
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Select Item"]]//*[normalize-space()="×"]', { optional: true, insideModal: true });
  // Patient Name (Patient & Doctor Name Must = Yes in QA GST Chemist)
  await app.click('[formcontrolname="PatientName"]');
  await app.press('Space');
  await app.waitText('PATIENT LIST');
  await app.sleep(2);
  await app.clickText('Sample Patient', { insideModal: true });
  await app.sleep(2);
  await app.click('[formcontrolname="ledgerName"]');
  await app.press('Space');
  await app.waitText('Select Party');
  await app.sleep(2);
  // Pick QA_Party_Debtor
  await app.click('xpath=//ngb-modal-window//div[@col-id][normalize-space()="QA_Party_Debtor"]', { insideModal: true, note: 'Pick QA_Party_Debtor' });
  await app.press('Enter');
  await app.sleep(3);
  await app.assertValue('[formcontrolname="ledgerName"]', 'QA_Party_Debtor');
  // Not established (see the fixme reason):
  //   add QA_MRP_TAX_ITEM (MRP 112, rate 100, GST 12%) qty 1
  //   bill discount 10% in [formcontrolname="billDiscountInPercent"]
  //   CGST 6.00 + SGST 6.00 (GST 12.00 on taxable 112 x 100 / 112 = 100.00)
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
