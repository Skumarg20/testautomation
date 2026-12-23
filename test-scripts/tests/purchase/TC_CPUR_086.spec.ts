// TC_CPUR_086: Email button on the purchase list opens the mail form (do not send)   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: purchase bill from lib/outstandingMoreSteps.purchaseBill (live 14-Dec-2026); list and search box from
// lib/purchaseSteps.ts; row check box and the Email form words (To, Subject) from the old AI script.
// Test data the script makes itself: a NEW supplier (QA_Sup_CPUR_086_<time>) and its purchase bill of 100.00 (QA086_<time>).
// Data notes: company QA GST Billing General (os.COMPANY). NOTHING IS SENT: the form's Send button is never clicked;
// every request after the form opens is recorded and none may be a mail send.
// QUESTION: the sheet's ref says the attachment in the form is UNVERIFIED; the form is expected to name the bill's PDF
// (a '.pdf' name or the word 'Attach').
// Destructive: creates a supplier and a purchase bill; the bill is deleted at the end.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';
import * as pur from '../../lib/purchaseSteps';

const FORM = 'xpath=(//ngb-modal-window[contains(.,"Subject")])[last()]';

test('Email button on the purchase list opens the mail form (do not send) → new bill → Purchase > Bill → tick the bill → Email → form with To, Subject and the bill attached → close → nothing sent',
  { tag: ['@TC_CPUR_086', '@p3', '@purchase', '@email'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_086', createsData: true });
  const supplier = os.freshName('QA_Sup_CPUR_086');
  const inv = os.freshName('QA086');
  const sent: string[] = [];
  const onReq = (r: import('@playwright/test').Request) => {
    if (r.method() !== 'GET' && /mail|email|send/i.test(r.url())) sent.push(`${r.method()} ${r.url()}`);
  };

  // Precondition: a saved purchase bill
  await app.useCompany(os.COMPANY);
  await omore.purchaseBill(app, supplier, inv, 100);

  await test.step('1. Open Purchase > Bill', async () => {
    await pur.purchaseBillList(app);
    await app.fill('#SearchBox >> visible=true', inv, { note: `Search ${inv}` });
    await app.sleep(2.5);
    await app.assertVisible(pur.billRow(inv));
  });

  await test.step("2. Tick the bill's check box", async () => {
    await app.click(`xpath=(${pur.listRow(inv, 'partyBillNo')}//*[self::input[@type="checkbox"] or contains(@class,"ag-selection-checkbox") or contains(@class,"ag-checkbox-input")])[1]`, { note: `Tick ${inv}` });
    await app.sleep(1);
  });

  await test.step('3. Click Email', async () => {
    await app.click('xpath=(//*[(self::button or self::a) and (normalize-space()="Email" or @title="Email" or @title="E-mail") and not(ancestor::ngb-modal-window)])[1]', { note: 'Email' });
    await app.waitText('Subject');
  });

  await test.step('4. Look at the form (to, subject, attachment)', async () => {
    const text = (await app.page.locator(FORM).innerText()).replace(/\s+/g, ' ');
    await app.note(`Email form: ${text.slice(0, 400)}`);
    await app.screenshot('TC_CPUR_086');
    expect(text, "the form has 'To'").toMatch(/\bTo\b/);
    expect(text, "the form has 'Subject'").toMatch(/Subject/i);
    expect(text, 'the bill is attached').toMatch(/\.pdf|attach/i);
  });

  await test.step('5. Close the form without sending', async () => {
    app.page.on('request', onReq);
    await app.press('Escape', { note: 'Close the form (never Send)' });
    await app.sleep(2);
    await app.click(`${FORM}//button[contains(normalize-space(),"Close") or normalize-space()="×" or contains(@class,"close")]`, { optional: true, insideModal: true, note: 'Close (when still open)' });
    await app.sleep(3);
    app.page.off('request', onReq);
    expect(await app.page.locator(FORM).count(), 'the Email form is closed').toBe(0);
    expect(sent, 'nothing is sent after closing').toEqual([]);
  });

  // clean-up: delete the test bill
  await pur.deleteBill(app, inv);
  await os.home(app);
});
