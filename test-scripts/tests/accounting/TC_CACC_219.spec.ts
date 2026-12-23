// TC_CACC_219: Advance part of a receipt is shown as 'Adv:' in the narration   (P3; Credit_Note_v1.0 Fig 1.3 'Adv: AD0001,')
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// The old AI script (never run) is overwritten: it changed 'Mode of Payment required in Sale' only to save its bill and
// checked the narration only optionally.
// Test data the script makes itself: a NEW Bill-By-Bill debtor QA_Party_C219_<time> (the case's QA_Party_Debtor) with
// exactly one open credit sale bill of 500 (QA_Item_Exempt 10 x 50, 0% GST, lib/outstandingSteps.saleBill).
// Data notes: company QA GST Billing General (os.COMPANY). Receipt, Bill Adjustment (advance prompt answered Yes) and the
// Outstanding report are the live-seen steps of lib/outstandingSteps (FE_OS_010 saved an advance this way).
// Destructive: creates a bill and a receipt; the receipt and the bill are deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

const REMARK = '[formcontrolname="remark"]';

test("Advance part of a receipt is shown as 'Adv:' in the narration",
  { tag: ['@TC_CACC_219', '@p3', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_219', createsData: true });
  const party = os.freshName('QA_Party_C219');
  let bill = '';
  let prompt = '';
  let narration = '';

  await app.useCompany(os.COMPANY);
  bill = await os.saleBill(app, party, 500, { create: true });   // exactly one open bill of 500

  await test.step('1-2. Open Accounting Trans. > Receipt > Create (single entry), Receipt Mode Cash; Party QA_Party_Debtor, Amount 800, Enter.', async () => {
    await os.receiptTo(app, party, 800);
  });

  await test.step('3. In Bill Adjustment adjust 500 against the bill.', async () => {
    await os.adjTick(app, bill);
    const foot = await os.adjFooter(app);
    expect(foot.adjusted, 'Adjusted Amount 500').toBe(500);
    expect(foot.pending, 'Pending Amount 300').toBe(300);
  });

  await test.step('4. Accept the prompt to transfer the remaining 300 into Advance.', async () => {
    prompt = await os.adjSave(app, 'Yes');
    expect(prompt, "the prompt offers the remaining 300 into Advance").toMatch(/300(\.00)?\s*Amount will be transfer+ed into Advance/i);
  });

  await test.step('5. Look at the line narration.', async () => {
    narration = await app.page.locator(REMARK).first().inputValue().catch(() => '');
    await app.note(`Narration: ${JSON.stringify(narration)}`);
    expect(narration, `narration contains 'Agst: ${bill}'`).toMatch(new RegExp(`Agst:\\s*${bill}`));
    expect(narration, "narration contains 'Adv: <advance ref>,' (e.g. 'Adv: AD0001,')").toMatch(/Adv:\s*\S+,/);
  });

  await test.step('6. Press F10 / End to Save and look at the ledger report narration.', async () => {
    await os.saveReceipt(app);
    // QUESTION: the Ledger report route (/ledger/:type/:urldata) needs urldata that is not known; the narration saved with
    // the receipt is read from the voucher instead.
    await os.openReceipt(app, party);
    const saved = await app.page.locator(REMARK).first().inputValue().catch(() => '');
    expect(saved.replace(/\s+/g, ' ').trim(), 'the saved narration is the same text').toBe(narration.replace(/\s+/g, ' ').trim());
    await os.home(app);
    // expected: Outstanding shows the bill at 0 and an advance (negative) row of 300
    const r = await os.outstanding(app, party, 'TC_CACC_219_outstanding', { showAll: true });
    const row = r.rows.find((x) => x.BillNo === bill);
    expect(row ? row.Outstanding : 0, `bill ${bill} is at 0`).toBe(0);
    expect(r.rows.filter((x) => x.Outstanding === -300).length, 'an advance (negative) row of 300').toBe(1);
  });

  // clean-up: the receipt (with its advance), then the bill
  await os.deleteReceipt(app, party);
  await os.deleteBill(app, bill);
  await os.home(app);
});
