// TC_GRBI_377: Loose (Unit in Decimal) item keeps a fractional scheme free as quantity - 'Free Scheme Allowed ?'
// Source YAML: test-cases/trades/trade_grocery_billing.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Settings: Free Quantity Required in Sale = Yes
//   - Data: item 'Toor Dal (loose)' with Unit in Decimal ticked, rate 120.00/kg, batch scheme 10+1
//   - Manual steps: Sale bill -> Toor Dal qty 5 kg (free works out to 0.5)
//   - KB: transaction-flow.md 7ac 7 ('Decimal item, Control Room 188 on: schemevaluecal returns 0... the fractional free stays a quantity and nothing is subtracted; confirmation text Free Scheme Allowed ?' global.ts:19366)
// Expected:
//   - Prompt 'Free Scheme Allowed ?' appears
//   - Free 0.5 kg stays as quantity; amount = 5 x 120.00 = 600.00 (no scheme value deducted)
// Sources: careportal:309430/309434/309436/309439, KBM 6.2 (from the case); TC_GRBI_327 (not run)
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Loose item fractional free → Toor Dal (loose) batch scheme 10+1 → qty 5 kg → \'Free Scheme Allowed ?\', free 0.5 kg, amount 600.00', { tag: ['@TC_GRBI_377', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'the scheme named by the case does not exist in any QA company and the Scheme Master / Load Scheme controls were never recorded in a passing spec (siblings TC_GRBI_326-349 are not-run AI scripts)');
  app.meta({ id: 'TC_GRBI_377', createsData: false });
  // Open the QA test company QA GST Grocery (the library puts it back to its baseline first)
  await app.useCompany('QA GST Grocery');
  // Control Room: Sales Promotions = Yes for this test (schemes apply in sale; put back after it)
  await app.ensureSetting('Sales Promotions = Yes');
  // Control Room: Free Quantity Required in Sale = Yes for this test (Free column; put back after it)
  await app.ensureSetting('Free Quantity Required in Sale = Yes');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Alt+N: new Sale Bill (Cash Account)
  await app.press('Alt+n');
  await app.waitText('Invoice Value');
  await app.sleep(2);
  // Not established (see the fixme reason):
  //   Toor Dal (loose) batch scheme 10+1 → qty 5 kg → 'Free Scheme Allowed ?', free 0.5 kg, amount 600.00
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
