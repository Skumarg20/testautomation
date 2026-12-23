// TC_CACC_220: Typed narration after the auto part is kept when the bill adjustment is changed   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// The old AI script (never run) used the shared party QA_Party_Debtor with the 12% item (bills of 448, not 400) and other
// runs' bills in the window; it is overwritten here.
// Test data the script makes itself: a NEW Bill-By-Bill debtor QA_Party_C220_<time> (the case's QA_Party_Debtor) with two
// open credit sale bills A and B of 400 each (QA_Item_Exempt 8 x 50, 0% GST, lib/outstandingSteps.saleBill).
// Data notes: company QA GST Billing General (os.COMPANY). Receipt and Bill Adjustment steps from lib/outstandingSteps
// (seen live); going back to the amount cell re-opens the adjustment (old script's path, TODO live).
// Destructive: creates two bills and a receipt; the receipt and the bills are deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

const REMARK = '[formcontrolname="remark"]';
const EXTRA = ' QA extra note';

test('Typed narration after the auto part is kept when the bill adjustment is changed',
  { tag: ['@TC_CACC_220', '@p3', '@accounting', '@edit'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_220', createsData: true });
  const party = os.freshName('QA_Party_C220');
  let billA = '';
  let billB = '';
  let nar2 = '';
  const narration = async () => app.page.locator(REMARK).first().inputValue().catch(() => '');

  await app.useCompany(os.COMPANY);
  billA = await os.saleBill(app, party, 400, { create: true });
  billB = await os.saleBill(app, party, 400);

  await test.step('1-2. Open Accounting Trans. > Receipt > Create, Receipt Mode Cash; Party QA_Party_Debtor, Amount 400, Enter; adjust against bill A.', async () => {
    await os.receiptTo(app, party, 400);
    await os.adjTick(app, billA);
    expect((await os.adjFooter(app)).adjusted, 'Adjusted Amount 400').toBe(400);
    await os.adjSave(app);
    const nar1 = await narration();
    await app.note(`Narration after adjusting A: ${JSON.stringify(nar1)}`);
    expect(nar1, `auto narration 'Agst: ${billA}'`).toMatch(new RegExp(`Agst:\\s*${billA}`));
  });

  await test.step("3. In the narration, after the auto text, type ' QA extra note'.", async () => {
    await app.click(REMARK, { note: 'Narration' });
    await app.press('End', { target: REMARK });
    await app.press('Control+End', { target: REMARK });
    for (const ch of EXTRA) await app.press(ch === ' ' ? 'Space' : ch, { target: REMARK, note: `Type '${EXTRA}'` });
    expect(await narration(), 'the typed text is in the narration').toContain(EXTRA.trim());
  });

  await test.step('4. Go back to the amount cell and re-open the bill adjustment; remove A and adjust against B.', async () => {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="drAmount"])[1]', { note: 'Back to the amount' });
    await app.sleep(1);
    await app.press('Enter', { target: '#txt-drAmount-0' });
    await app.sleep(1.5);
    await app.press('Enter', { target: '#txt-crAmount-0', optional: true, unlessText: 'Bill Adjustment', note: 'Short amount 0' });
    await app.waitText('Bill Adjustment');
    await app.sleep(1.5);
    await os.adjTick(app, billA);   // remove A
    await os.adjTick(app, billB);   // adjust B
    const rows = await os.adjRows(app);
    await app.note(`Bill Adjustment rows: ${JSON.stringify(rows)}`);
    expect((await os.adjFooter(app)).adjusted, 'Adjusted Amount 400 (bill B only)').toBe(400);
    await os.adjSave(app);
  });

  await test.step('5. Look at the narration.', async () => {
    nar2 = await narration();
    await app.note(`Narration after the change: ${JSON.stringify(nar2)}`);
    expect(nar2, `the auto part changes to 'Agst: ${billB}'`).toMatch(new RegExp(`Agst:\\s*${billB}`));
    expect(nar2, `'Agst: ${billA}' is gone`).not.toMatch(new RegExp(`Agst:\\s*${billA}(?!\\d)`));
    const at = nar2.indexOf(EXTRA.trim());
    expect(at, `the typed text '${EXTRA}' is still there`).toBeGreaterThanOrEqual(0);
    expect(at, 'it is after the auto part').toBeGreaterThan(nar2.indexOf(billB));
  });

  await test.step('6. Press F10 / End to Save.', async () => {
    await os.saveReceipt(app);
    // expected: saved voucher and ledger narration show the same final text
    // QUESTION: the Ledger report route (/ledger/:type/:urldata) needs urldata that is not known; the saved voucher is read.
    await os.openReceipt(app, party);
    const saved = await narration();
    expect(saved.replace(/\s+/g, ' ').trim(), 'the saved voucher shows the same final text').toBe(nar2.replace(/\s+/g, ' ').trim());
    await os.home(app);
  });

  // clean-up: the receipt, then both bills
  await os.deleteReceipt(app, party);
  await os.deleteBill(app, billA);
  await os.deleteBill(app, billB);
  await os.home(app);
});
