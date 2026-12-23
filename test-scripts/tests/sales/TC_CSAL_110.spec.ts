// TC_CSAL_110: Return against a bill carries the bill's volume discount proportionally   (P2)
// Source: test-cases/trades/common_sale.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Screens reused from live-verified siblings: TC_CSAL_043 (19-Nov-2026, QA Billing General: Control Room 'Volume
// Discount 1st? #1 = Percentage', grid box #txt-volumediscount-0, loss alert Yes) and TC_CSAL_104 (20-Nov-2026: Sale >
// Return > + > 'Returns of Bills' with #txtbillNo, Ok, 'Loading Bills', tick the item, Ok, item loaded, Qty changed).
// Test data the script makes itself: a NEW party per run (QA_Party_110_<time>) and one sale bill for it: QA_Item_GST12
// qty 10 at its own rate with a volume discount of 10% on the row.
// Data notes: the sheet's 'e.g. 100 lumpsum' volume discount is given as 10% (the volume-discount mode seen live); the
// expected values are derived from the bill itself: return of 5 of 10 = half of the bill's Invoice Value, and NOT
// 5 x gross rate x 1.12.
// QUESTION: the option name of the lumpsum (amount) volume-discount mode was never read live, so percent mode is used.
// Destructive: creates a party, a sale bill and a sale return (kept: a return made against a bill may be adjusted).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as omore from '../../lib/outstandingMoreSteps';

const COMPANY = 'QA Billing General';
const ITEM = 'QA_Item_GST12';
const GST = 12;
const VOL = 10;          // volume discount % on the row
const M = 'ngb-modal-window';
const modalsText = async (app: App) => (await app.page.locator(`${M}:visible`).allInnerTexts().catch(() => [])).join('\n');
const invoiceValue = async (app: App) => os.num((await app.page.locator('div.bill-value-text').first().innerText().catch(() => '')).replace(/^[^:]*:/, ''));

/** F10 until saved ('Allow Without Bill No.?' Yes, Mode Of Payment SAVE, loss alert Yes). Returns the toasts. */
async function save(app: App): Promise<string> {
  const toasts = os.watchToasts(app);
  for (let i = 0; i < 8 && !/Successfully/i.test(await toasts()); i++) {
    const t = await modalsText(app);
    if (/Allow Without Bill No|loss/i.test(t)) await app.click('#btnYes', { insideModal: true, note: 'Yes' });
    else if (/Mode Of Payment/i.test(t)) await app.click('xpath=//ngb-modal-window//button[normalize-space()="SAVE"]', { insideModal: true, note: 'Mode Of Payment: SAVE' });
    else await app.press('F10', { note: 'F10 Save' });
    await app.sleep(2.5);
  }
  return toasts();
}

test("Return against a bill carries the bill's volume discount proportionally",
  { tag: ['@TC_CSAL_110', '@p2', '@sales', '@sale-return'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_110', createsData: true });
  const party = os.freshName('QA_Party_110');
  let bill = '';
  let rate = 0;
  let billValue = 0;

  await test.step('Precondition: a saved sale bill for QA_Party1 with QA_Item1 Qty 10 and a volume discount on that row', async () => {
    await app.useCompany(COMPANY);
    await app.ensureSetting('Ask Party in Retail Billing #1 = Ask');
    await app.setSetting('Volume Discount 1st? #1 = Percentage');
    await omore.newParty(app, party);
    await os.newSaleBill(app);
    await os.pickParty(app, party);
    bill = await app.readValue('[formcontrolname="entryNo"]', 'billNo', { note: 'Bill No.' });
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell' });
    await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item' });
    await app.waitText('Total no of items');
    await app.fill('input#searchItems', ITEM, { insideModal: true });
    await app.sleep(2.5);
    await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${ITEM}"]`, { insideModal: true });
    await app.press('Enter', { note: `Take ${ITEM}` });
    await app.sleep(2);
    if (await os.seen(app, 'Closing Qty.')) { await app.press('Enter', { note: 'Lot window: take the lot' }); await app.sleep(1.5); }
    await app.press('Control+A', { target: '#txt-quantity-0' });
    await app.fill('#txt-quantity-0', '10', { note: 'Qty 10' });
    await app.press('Enter', { target: '#txt-quantity-0' });
    await app.sleep(1);
    rate = os.num(await app.readValue('#txt-salePurchaseRate-0', 'rate', { note: 'Rate (gross)' }));
    await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
    await app.press('Enter', { target: '#txt-discount1-0' });
    await app.sleep(1);
    await app.press('Control+A', { target: '#txt-volumediscount-0' });
    for (const ch of String(VOL)) await app.press(ch, { target: '#txt-volumediscount-0' });
    await app.press('Enter', { target: '#txt-volumediscount-0', note: `Volume discount ${VOL}% on the row` });
    await app.sleep(1.5);
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { optional: true, insideModal: true, note: 'Loss alert: Yes' });
    await app.sleep(1.5);
    billValue = await invoiceValue(app);
    const want = Math.round(10 * rate * (1 - VOL / 100) * (1 + GST / 100) * 100) / 100;
    expect(Math.abs(billValue - want), `the bill carries the volume discount: ${want.toFixed(2)}`).toBeLessThanOrEqual(0.01);
    expect(await save(app), 'the bill is saved').toMatch(/Sale Bill Saved Successfully/i);
    await os.home(app);
  });

  let netRate = 0;
  await test.step('1. Open the bill and note its net rate per unit (row amount / 10)', async () => {
    await os.openBill(app, bill);
    const v = await invoiceValue(app);
    expect(v, 'the saved bill shows the same value').toBe(billValue);
    netRate = v / 10;                                     // per unit, tax included (12% on every unit)
    await app.note(`net rate per unit (with 12% GST) = ${v} / 10 = ${netRate}`);
    await os.home(app);
  });

  await test.step('2. Open Sale > Return > + (Create), select QA_Party1', async () => {
    await app.openScreen('sale_return', { note: 'Sale > Return > +' });
    await app.waitText('Select Party');
    await app.sleep(2);
    await os.pickParty(app, party);
  });

  await test.step('3. Choose the return against that bill and load QA_Item1', async () => {
    await app.waitText('Returns of Bills');
    await app.assertValue('#txtbillNo', bill, { note: `the bill ${bill}` });
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
    await app.waitText('Loading Bills');
    await app.click(`xpath=//ngb-modal-window//div[@role="row"][.//span[@ref="eValue"][normalize-space()="${ITEM}"]]//span[contains(@class,"ag-icon-checkbox-unchecked")][not(contains(@class,"ag-hidden"))]`, { optional: true, insideModal: true, note: `Tick ${ITEM}` });
    await app.click('xpath=//ngb-modal-window//button[normalize-space()="Ok"]', { insideModal: true });
    await app.sleep(2);
    await app.assertVisible(`xpath=//div[@row-index="0"]//div[@col-id="itemLinkID"][contains(.,"${ITEM}")]`, { note: `${ITEM} loaded from the bill` });
  });

  await test.step('4. Change Qty to 5 and press Enter', async () => {
    await app.click('xpath=//div[@row-index="0"]//div[@col-id="quantity"]', { note: 'Qty cell' });
    await app.press('Control+a');
    await app.press('5', { note: 'Qty 5' });
    await app.press('Enter');
    await app.sleep(2);
  });

  await test.step('5. Read the row amount, then press F10', async () => {
    const got = await invoiceValue(app);
    const want = Math.round(5 * netRate * 100) / 100;
    const gross = Math.round(5 * rate * (1 + GST / 100) * 100) / 100;
    await app.screenshot('TC_CSAL_110_return');
    expect(Math.abs(got - want), `return value = 5 x the bill's net rate = ${want.toFixed(2)} (shown ${got})`).toBeLessThanOrEqual(0.01);
    expect(got, `the volume discount is not ignored (not 5 x gross rate = ${gross.toFixed(2)})`).not.toBe(gross);
    expect(await save(app), 'the return is saved').toMatch(/Sale Return Credit Note Saved Successfully|Saved Successfully/i);
    await os.home(app);
  });
});
