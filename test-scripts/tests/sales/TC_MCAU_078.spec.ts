// TC_MCAU_078: Serial picked in an open sale bill is held and not offered in a second open bill
// Source YAML: test-cases/trades/trade_mobile_computer_auto.yaml (draft case; spec written by hand from the case, this spec is now the source)
// Module: sales   Priority: p1   Category: CORE
// Preconditions:
//   - Manual steps: tab 1 Sale Bill -> pick serial SN1 (do not save); tab 2 Sale Bill -> same item -> open serial window
//   - Open question: whether held serials are hidden or shown as unavailable. Re-check 2026-11-17: jira:MBC-727 (Done, manual un-hold of a sale bill) and support:MB-35873 (stock shown as hold) confirm holds exist, not how a held serial looks in another bill
//   - KB: shared-child-components.md section 3 (sale parameter window places a hold on stock); system-kb transaction.md part-39 (APIs saleHoldStock/SaveParameterizeHoldStock, DeleteParameterizeHoldStock); 09 doc K14 (ParameterSaleHoldStock)
// Expected:
//   - SN1 is not selectable in tab 2 while tab 1 holds it
// Sources: shared-child-components.md 3 (from the case); TC_MCAU_073, TC_MCAU_079
// Status: fixme (see the reason in the test)
import { test } from '../../lib/fixtures';

test('Held serial not offered in a second bill → bill tab 1 picks QASN1 (unsaved) → bill tab 2 same item → QASN1 not selectable', { tag: ['@TC_MCAU_078', '@p1', '@sales'] }, async ({ app }) => {
  test.fixme(true, 'The case is unverified (open question: hidden or shown unavailable) and needs two browser tabs on one login; the library drives one page');
  app.meta({ id: 'TC_MCAU_078', createsData: false });
  // Open the QA test company QA Mobile Trade (the library puts it back to its baseline first)
  await app.useCompany('QA Mobile Trade');
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
  // Not established (see the fixme reason):
  //   tab 1: sale bill, QA_Item_IMEI, tick QASN1, keep open
  //   tab 2: sale bill, QA_Item_IMEI: QASN1 not selectable
  await app.press('Alt+h');
  await app.click('#btnYes', { optional: true, insideModal: true });
});
