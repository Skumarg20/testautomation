// TC_CACC_257: Del key in voucher detail view asks confirmation before deleting   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it received from the ledger 'Additional Charges On Free
// Items' (not a debtor), so 'the party outstanding is restored' could not be checked.
// Test data the script makes itself: a NEW Bill-By-Bill debtor per run (QA_Party_CACC_257_<time>), a credit sale bill of
// ₹1,000 (QA_Item_Exempt 20 x 50) and a Cash receipt of ₹500 adjusted against it (lib/outstandingSteps saleBill /
// receipt, live-verified by FE_OS_004 / FE_OS_006). Before the delete the bill's outstanding is 500; after it, 1,000.
// Data notes: company QA GST Billing General (the proven sale/receipt data is there; the sheet allows any QA company).
// Destructive: saves a sale bill and a receipt, and deletes the receipt (the case's subject), only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const row = (party: string) => `xpath=(//div[@role="row"][.//div[@col-id="tmp_ledgername" and normalize-space(.)="${party}"]])[1]`;

async function receiptList(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('receipt', { note: 'Accounting Trans. > Receipt (list)' });
  await app.waitText('Receipt Voucher List');
  await app.sleep(3);
}

async function openInDetail(app: App, party: string): Promise<void> {
  await app.click(`${row(party)}//div[@col-id="tmp_ledgername"]`, { note: `Receipt of ${party}` });
  await app.sleep(1);
  await app.press('Enter', { note: 'Open it in detail view' });
  await app.sleep(4);
  await app.assertText(party, { note: 'the receipt is open' });
}

test('Del key in voucher detail view asks confirmation before deleting → receipt ₹500 of a new debtor → Del → confirmation → No keeps it → Del → Yes → deleted, gone from the list and Day Book, outstanding back to ₹1,000',
  { tag: ['@TC_CACC_257', '@p2', '@accounting', '@voucher-delete'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_257', createsData: true });
  const party = os.freshName('QA_Party_CACC_257');
  let bill = '';

  await test.step('Precondition: a receipt saved today: the test debtor 500 received in Cash (against its ₹1,000 bill)', async () => {
    await app.useCompany(os.COMPANY);
    bill = await os.saleBill(app, party, 1000, { create: true });
    await os.receipt(app, party, 500, [bill]);
    const r = await os.outstanding(app, party, 'TC_CACC_257_before');
    expect(r.rows.find((x) => x.BillNo === bill)?.Outstanding, 'before the delete the bill has 500 outstanding').toBe(500);
  });

  await test.step('1. Open Accounting Trans. > Receipt (list)', async () => {
    await receiptList(app);
    await app.assertVisible(row(party), { note: 'the QA_ receipt is listed' });
  });

  await test.step('2. Find the QA_ receipt and press Enter to open it in detail view', async () => {
    await openInDetail(app, party);
  });

  await test.step('3. Press Del', async () => {
    await app.press('Delete', { note: 'Del' });
    await app.sleep(1.5);
  });

  await test.step('4. Read the confirmation box and click No', async () => {
    const txt = (await om.windowsText(app)).replace(/\s+/g, ' ');
    await app.note(`Confirmation: ${txt}`);
    expect(txt, 'Del shows a delete confirmation box').toMatch(/delete/i);
    await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="No"]', { insideModal: true, note: 'No' });
    await app.sleep(2);
  });

  await test.step('5. Check the voucher is still open and still in the list', async () => {
    expect(await os.seen(app, 'deleted successfully'), 'No: nothing is deleted').toBe(false);
    await app.assertText(party, { note: 'the voucher is still open' });
    await receiptList(app);
    expect(await app.page.locator(row(party)).count(), 'No: the receipt is still in the list').toBeGreaterThan(0);
  });

  await test.step('6. Open it again, press Del, then click Yes', async () => {
    await openInDetail(app, party);
    const toasts = os.watchToasts(app);
    await app.press('Delete', { note: 'Del' });
    await app.sleep(1.5);
    await app.click('xpath=(//ngb-modal-window)[last()]//button[normalize-space()="Yes"]', { insideModal: true, note: 'Yes' });
    for (let t = 0; t < 20 && !/deleted/i.test(await toasts()); t++) await app.sleep(0.5);
    app.vars.said = `${await toasts()} ${await om.windowsText(app)}`;
  });

  await test.step('7. Read the message and look at the receipt list', async () => {
    expect(String(app.vars.said), "Yes: 'Voucher Record deleted successfully' is shown").toMatch(/Voucher Record deleted successfully/i);
    await receiptList(app);
    expect(await app.page.locator(row(party)).count(), 'the receipt leaves the list').toBe(0);
  });

  await test.step('8. Open Report > Day Book for today', async () => {
    await os.home(app);
    await app.goto('/report/daybook/db-default');
    await app.waitText('Day Book');
    await app.sleep(4);
    const rows = await app.page.locator(`xpath=//div[@role="row"][contains(normalize-space(.),"${party}")]`).allInnerTexts();
    await app.note(`Day Book rows of ${party}: ${JSON.stringify(rows)}`);
    expect(rows.filter((t) => /Receipt|Rcpt/i.test(t)).length, 'the receipt is gone from the Day Book').toBe(0);
    const r = await os.outstanding(app, party, 'TC_CACC_257_after');
    expect(r.rows.find((x) => x.BillNo === bill)?.Outstanding, 'the party outstanding is restored (the bill back to 1,000)').toBe(1000);
  });

  await os.home(app);
});
