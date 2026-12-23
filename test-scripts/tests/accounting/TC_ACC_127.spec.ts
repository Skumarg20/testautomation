// TC_ACC_127: Advance Receipt Creation   (P2; scenario OA-061: Advance Receipt ₹1,000)
// Source: test-cases/library/accounting.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Overwrites the old AI script (never run). Built on the proven Outstanding steps (lib/outstandingSteps.ts: receipt with no
// bill saved as advance, as FE_OS_010 passed live).
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_ACC_127_<time>, made from Select Party of a
// sale bill that is left unsaved, as FE_OS_010) and its advance receipt.
// Data notes: the sheet's company QA Garment is replaced by QA GST Billing General (os.COMPANY), the company of the proven
// Outstanding steps (TC_ACC_072 / FE_OS_004, 11-Dec-2026). Reference Type 'Advance' is chosen when the window offers it; when
// not, F10 with no bill selected moves the amount to Advance (FE_OS_010).
// Destructive: creates a receipt, only in the QA company, for its own new party.
// Written 16-Dec-2026 from the sheet steps. 17-Dec-2026: manual QA review (Accoutning test cases16_12.xlsx, Pass) says
// "Steps required only 1 to 5": the outstanding-report steps 6-7 are removed; the case ends when the receipt is saved.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const REF_TYPE = 'xpath=(//ngb-modal-window)[last()]//select[@id="drpRefType"]';

test('Advance Receipt Creation → new Bill-By-Bill customer → Receipt 1,000, Enter, Enter → Bill Adjustment: Reference Type Advance, F10 → End → Receipt Voucher Saved Successfully',
  { tag: ['@TC_ACC_127', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_ACC_127', createsData: true });
  const party = os.freshName('QA_Party_ACC_127');

  await test.step('1. Log in and open company QA Garment', async () => {
    await app.useCompany(os.COMPANY);   // QA GST Billing General: see the data notes at the top
    await om.newParty(app, party);      // the case's new customer (precondition)
  });

  await test.step('2-3. Accounting Trans. > Receipt > Create; Cash Account; the case\'s customer; Amount 1000, Enter, Enter: Bill Adjustment opens', async () => {
    await os.receiptTo(app, party, 1000);
  });

  await test.step('4. In Bill Adjustment set Reference Type = Advance (no bill selected) and press F10', async () => {
    const options = await app.page.locator(REF_TYPE).evaluate((e) => [...(e as HTMLSelectElement).options].map((o) => o.text.trim())).catch(() => [] as string[]);
    await app.note(`Reference Type offers: ${JSON.stringify(options)}`);
    if (options.includes('Advance')) {
      await app.select('#drpRefType', 'Advance', { insideModal: true, note: "Reference Type 'Advance'" });
      await app.sleep(1.5);
      const shown = await app.page.locator(REF_TYPE).evaluate((e) => (e as HTMLSelectElement).selectedOptions[0]?.text.trim() || '').catch(() => '');
      expect(shown, 'Reference Type shows Advance').toBe('Advance');
      const refs = (await os.adjRows(app)).map((r) => r.ref);
      await app.note(`Bill Adjustment rows after Advance: ${JSON.stringify(refs)}`);
      expect.soft(refs.some((r) => /^AD/i.test(r)), 'the advance row carries a Ref No AD..').toBe(true);
    } else {
      await app.note("Reference Type has no 'Advance' option: F10 with no bill selected moves the amount to Advance");
    }
    expect((await os.adjFooter(app)).selected, 'no bill selected').toBe(0);
    await os.adjSave(app, 'Yes');
  });

  await test.step('5. Press End to save ("Receipt Voucher Saved Successfully !"); note the number as ADV', async () => {
    await os.saveReceipt(app);   // waits for 'Receipt Voucher Saved Successfully'
  });

  await os.home(app);
});
