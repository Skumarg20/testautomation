// TC_GRBI_100: Sale Bill: F8 on the quantity cell reads the weight from the scale
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: SUPPORTING
// Preconditions:
//   - Settings: Weighing Scale Required = Yes, port configured
//   - Data: agent running, scale shows 0.750 kg; loose item rate 120 (Unit in Decimal = Y)
//   - Manual steps: Sale > Bill > Create -> party -> add the loose item -> Qty cell -> F8
//   - KB: business-config-integration.md CFG-21 (F8 weighing scale on qty cells, template.sale.decimalformat.ts); verification-frontend-2026-11-02.md 4.1 (4332 read at sale 19357); 13-configuration-and-number-series.md 4a (S:19319)
//   - Open question: the sale-bill handler was not read line by line; assumed to behave like POS checkItemWeight. Re-check 2026-11-17: careportal:308280 (How to Pick Quantity through Weighing Machine) shows only the setup steps in the KB result; F8 in the sale bill is not described.
// Expected:
//   - Qty = 0.750, Amount = 0.750 x 120 = 90.00
// Sources: business-config-integration.md CFG-21 (from the case); TC_GRBI_101
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Sale bill F8 reads the scale → Weighing Scale Required = Yes → loose item rate 120 → Qty cell → F8 with the scale at 0.750 kg → Qty 0.750, Amount 90.00', { tag: ['@TC_GRBI_100', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'Needs a running Marg Books Agent with a weighing scale showing 0.750 kg (hardware) and a loose item rate 120 with Unit in Decimal; the case is unverified');
  app.meta({ id: 'TC_GRBI_100', createsData: false });
  // Open the QA test company QA Billing General (the library puts it back to its baseline first)
  await app.useCompany('QA Billing General');
  // Control Room: Weighing Scale Required = Yes for this test (F8 reads the scale; put back after it)
  await app.ensureSetting('Weighing Scale Required = Yes');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Alt+N: new Sale Bill (Cash Account)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(2);
  // Not established (see the fixme reason):
  //   add the loose item, Qty cell, F8
  //   Qty 0.750, Amount 0.750 x 120 = 90.00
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
