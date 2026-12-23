// FE_OS_016: Modifying an adjusted sale return changes the bill balance (300 -> 500 -> 200)   (P2; was TC_ACC_087/088)
// Expected: after 500 the bill balance is 500; after 200 the bill balance is 800
// Reviewer remark (applied): the Bill Adjustment window does NOT open while the sale return is created. The return is
// saved first; then it is opened again and saved with the Tab key, which opens Bill Adjustment (Agst Ref -> tick the bill -> F10).
// Source: Downloads/TestCases.xlsx, sheet "Outstanding" (reviewed 11-Dec-2026; Remark column applied). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run (Sundry Debtors, no opening, Credit Days 0).
// Data fix found live: QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the 0% item is
// QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts
import { test, expect } from "../../lib/fixtures";
import * as os from "../../lib/outstandingSteps";

test('Modify adjusted sale return changes the bill balance → new debtor → Sale Bill 1,000 → Sale Return 300 → Tab save → adjust to the bill → edit the return to 500 → Tab save → adjust 500 → Outstanding 500 → edit to 200 → Tab save → adjust 200 → Outstanding 800',
  { tag: ['@FE_OS_016', '@p2', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_016', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_016');

  const bill = await os.saleBill(app, party, 1000, { create: true });
  const cn = await os.saleReturn(app, party, 300);
  await os.adjustReturn(app, cn, [bill]);
  let r = await os.outstanding(app, party, 'FE_OS_016_300');
  expect(r.rows.find((x) => x.BillNo === bill)?.Outstanding, 'balance after the 300 return').toBe(700);

  for (const [amount, balance] of [[500, 500], [200, 800]] as const) {
    // Credit Note list -> edit the return -> value = amount -> Tab save -> Bill Adjustment: Adjusted = amount -> F10
    const alert = await os.openReturn(app, cn);
    await app.note('Alert on opening the adjusted return: ' + (alert || '(none)'));
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="quantity"])[1]', { note: 'Qty cell of line 1' });
    await app.sleep(1);
    await os.setQty(app, amount);
    // Live 22-Dec-2026 (login 2, run 1): after the qty change the focus stayed in the grid (Disc 1 cell) with the
    // 'Item Details' panel open, and the Tab presses only walked the grid cells - no save, no Bill Adjustment. As after
    // opening the return (where Tab-save works), the Tabs start from the header: the panel is closed (its x) and the
    // Cr. Note No. box gets the focus first.
    // Run 2: the panel's x was not found and the Tabs again stayed in the grid. The Tab walk ends in the document's
    // save; here that save is pressed directly (the 'F10 / End Save' button), then the same prompts are answered as in a
    // Tab save (Allow Without Bill No. -> Yes, Bill Adjustment).
    await app.click('xpath=//*[normalize-space(text())="×"][ancestor::*[contains(normalize-space(.),"Item Details")]]', { optional: true, timeoutMs: 3000, note: 'Close the Item Details panel' });
    await app.click('xpath=//button[contains(normalize-space(.),"Save") and contains(normalize-space(.),"F10")]', { note: "Save (the 'F10 / End Save' button)" });
    await app.sleep(3);
    const said = await os.tabSave(app);
    await app.screenshot(`FE_OS_016_modify_${amount}`);
    expect(await os.seen(app, 'Bill Adjustment'), `Bill Adjustment opens after modifying the return to ${amount}. App said: ${said}`).toBe(true);
    const shown = await os.adjRows(app);
    await app.note(`Bill Adjustment rows after modifying to ${amount}: ${JSON.stringify(shown)}`);
    const a = shown.find((x) => x.ref === bill);
    if (!a) { await os.adjRefType(app, 'Agst Ref'); await os.adjTick(app, bill); }
    else if (a.adjusted !== amount) { if (a.adjusted > 0) await os.adjTick(app, bill); await os.adjTick(app, bill); }
    expect((await os.adjFooter(app)).adjusted, `Adjusted Amount ${amount}`).toBe(amount);
    await os.adjSave(app);
    await os.home(app);
    r = await os.outstanding(app, party, `FE_OS_016_${amount}`);
    expect(r.rows.find((x) => x.BillNo === bill)?.Outstanding, `bill balance after the return is ${amount}`).toBe(balance);
  }
  await os.home(app);
});
