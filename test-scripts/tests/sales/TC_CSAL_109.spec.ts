// TC_CSAL_109: Modified sale return with 20% bill discount saves (regression MB-31817)   (P2)
// Source: test-cases/trades/common_sale.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Steps reused: lib/outstandingSteps (Sale > Return > + with 'Returns of Bills' closed = manual return, 'Allow Without
// Bill No.?' Yes, Mode Of Payment SAVE, Credit Note list Edit = openReturn, deleteReturn; live 11/14-Dec-2026); the
// 'Bill Discount' box = the input after the label 'Bill Discount' (lib/invoiceTemplateSteps.groceryBill).
// Test data the script makes itself: a NEW party per run (QA_Party_109_<time>) and a sale return for it with
// QA_Item_GST12 qty 1 at the item's own rate R (read on screen), no bill discount.
// Expected value derived from that data: credit note value = R - 20% + 12% GST on the discounted value = R x 0.8 x 1.12.
// Company: QA GST Billing General.
// Destructive: creates a party and a sale return; the return is deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';

const ITEM = 'QA_Item_GST12';
const GST = 12;
const DISC = 20;
const M = 'ngb-modal-window';
const BILL_DISC = 'xpath=//label[normalize-space()="Bill Discount"]/following::input[1]';
const modalsText = async (app: App) => (await app.page.locator(`${M}:visible`).allInnerTexts().catch(() => [])).join('\n');
const invoiceValue = async (app: App) => os.num((await app.page.locator('div.bill-value-text').first().innerText().catch(() => '')).replace(/^[^:]*:/, ''));

/** F10 until the document saves: 'Allow Without Bill No.?' Yes, Mode Of Payment SAVE. Returns every toast seen. */
async function save(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  for (let i = 0; i < 8 && !/Successfully|check bill amount/i.test(await toasts()); i++) {
    const t = await modalsText(app);
    if (/Allow Without Bill No/i.test(t)) await app.click('#btnYes', { insideModal: true, note: 'Allow Without Bill No.? Yes' });
    else if (/Mode Of Payment/i.test(t)) await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'Mode Of Payment: SAVE' });
    else if (/check bill amount/i.test(t)) break;
    else await app.press('F10', { note: 'F10 Save' });
    await app.sleep(2.5);
  }
  return (await toasts()) + ' ' + (await modalsText(app)).replace(/\s+/g, ' ');
}

test('Modified sale return with 20% bill discount saves (regression MB-31817)',
  { tag: ['@TC_CSAL_109', '@p2', '@sales', '@sale-return'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_109', createsData: true });
  const party = os.freshName('QA_Party_109');
  let cn = '';
  let rate = 0;

  await test.step('Precondition: a saved Sale Return for QA_Party1 with item QA_Item_GST12 and no bill discount', async () => {
    await app.useCompany(os.COMPANY);
    await omore.newParty(app, party);
    await app.openScreen('sale_return', { note: 'Sale > Return > +' });
    await app.waitText('Select Party');
    await app.sleep(2);
    await os.pickParty(app, party);
    await app.waitText('Returns of Bills');
    await app.click('xpath=//ngb-modal-window//button[contains(@class,"close")]', { insideModal: true, note: 'Close Returns of Bills: manual return' });
    await app.sleep(3);
    await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item' });
    await app.waitText('Select Item');
    await app.sleep(1.5);
    await app.fill('input#searchItems', ITEM, { insideModal: true });
    await app.sleep(3);
    await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${ITEM}"]`, { insideModal: true });
    await app.press('Enter', { note: `Take ${ITEM}` });
    await app.sleep(2.5);
    if (await os.seen(app, 'Closing Qty.')) { await app.press('Enter', { note: 'Lot window: take the lot' }); await app.sleep(1.5); }
    await app.press('Control+a', { target: '#txt-quantity-0' });
    await app.fill('#txt-quantity-0', '1', { note: 'Qty 1' });
    await app.press('Enter', { target: '#txt-quantity-0' });
    await app.sleep(1);
    rate = os.num(await app.readValue('#txt-salePurchaseRate-0', 'rate', { note: 'Rate R of the item' }));
    expect(rate, 'the item has a sale rate').toBeGreaterThan(0);
    await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
    await app.sleep(1);
    await app.press('Enter', { target: '#txt-discount1-0', optional: true });
    await app.sleep(1.5);
    cn = await app.readValue('[formcontrolname="entryNo"]', 'crNo', { note: 'Cr. Note No.' });
    expect(await save(app), 'the return is saved').toMatch(/Sale Return Credit Note Saved Successfully/i);
    await os.home(app);
  });

  await test.step('1. Open Sale > Return, select the QA_ return and click Edit', async () => {
    await os.openReturn(app, cn);
  });

  await test.step('2. Press Tab to move to the bill discount box', async () => {
    await app.click(BILL_DISC, { note: 'Bill Discount box' });
    await app.sleep(1);
  });

  await test.step('3. Type Bill Discount 20 (%) and press Enter', async () => {
    await app.press('Control+a', { target: BILL_DISC });
    for (const ch of String(DISC)) await app.press(ch, { target: BILL_DISC, note: `Bill Discount ${DISC}` });
    await app.press('Enter', { target: BILL_DISC });
    await app.sleep(2);
  });

  await test.step('4. Press F10 to save', async () => {
    const said = await save(app);
    expect(said, "no 'check bill amount' message").not.toMatch(/check bill amount/i);
    expect(said, 'the modified return saves').toMatch(/Updated Successfully|Saved Successfully/i);
    await os.home(app);
  });

  await test.step('5. Re-open the return and read Goods Value, discount, tax and total', async () => {
    await os.openReturn(app, cn);
    const want = Math.round(rate * (1 - DISC / 100) * (1 + GST / 100) * 100) / 100;
    const got = await invoiceValue(app);
    await app.screenshot('TC_CSAL_109_reopened');
    expect(Math.abs(got - want), `credit note value = ${rate} - 20% + 12% tax on the discounted value = ${want.toFixed(2)} (shown ${got})`).toBeLessThanOrEqual(0.01);
    await os.home(app);
  });

  await test.step('Clean-up: delete the test return', async () => {
    const said = await os.deleteReturn(app, cn);
    expect(said, 'the test return is deleted').not.toMatch(/Can't Delete/i);
    await os.home(app);
  });
});
