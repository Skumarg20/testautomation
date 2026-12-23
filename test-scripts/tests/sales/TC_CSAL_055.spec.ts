// TC_CSAL_055: Show Bill wise Margin in Percentage / Amount / Both / No   (P3)
// Source: test-cases/trades/common_sale.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run).
// Test data the script makes itself: a NEW item per run (QA_Item_Margin_<time>) with Cost 80 and Sale Rate (A) 100, made
// in Master > Item > F2 'Create Item' (the fields of lib/testData.ensureItem, live 15-Dec-2026, plus #txtcost /
// #txtratea seen live in tests/inventory/TC_INV_024). The margin 20.00 = 100 - 80 is derived from that data.
// Data notes: the item takes the first tax category offered (ensureItem); the margin is on the item value, so the tax
// does not change 20.00. With no opening stock a negative-stock question may come on Qty 1: it is answered Yes (nothing
// is saved). Control Room 'Show Bill wise Margin in' (2 rows in the crawl: ddl3039, ddl3081; '#1' = Sale Bill assumed);
// the crawl's options are Percentage / Amount / Both(% and amount) - there is NO 'No' option.
// QUESTION: the sheet sets 'No' (registry 227 index 3); the live Control Room crawl offers no 'No'. Asserted as the sheet says.
// QUESTION: where the margin is shown on the bill was never read live; the text next to the word 'Margin' is read.
// Destructive: creates one item; nothing is saved in the bills (Esc > Yes). Settings are put back by the fixture.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as cr from '../../lib/controlRoom';

const COMPANY = 'QA Billing General';
const SETTING = 'Show Bill wise Margin in #1';
const COST = 80;
const RATE = 100;
const MARGIN = (RATE - COST).toFixed(2);        // 20.00

/** Master > Item > F2: a new item with Cost and Sale Rate A (no opening stock). */
async function createItem(app: App, item: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+i', { note: 'Item List' });
  await app.waitText('Item List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create Item' });
  await app.waitText('Create Item');
  await app.sleep(3);
  if ((await app.page.locator('#txtItemCode').isVisible().catch(() => false)) && !(await app.page.locator('#txtItemCode').inputValue().catch(() => ''))) {
    await app.fill('#txtItemCode', item.slice(0, 20), { note: 'Item Code' });
  }
  await app.fill('#txtProduct', item, { note: `Product ${item}` });
  await app.click('#unit', { note: 'Unit 1st' });
  await app.sleep(1);
  for (const k of 'PCS') await app.press(k);
  await app.sleep(2);
  await app.press('Enter');
  await app.sleep(1);
  await app.click('#hsn', { note: 'HSN/SAC' });
  await app.sleep(1);
  await app.press('Space', { note: 'HSN list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take the first HSN' });
  await app.sleep(1.5);
  await app.press('Space', { note: 'Tax Category list' });
  await app.sleep(2);
  await app.press('Enter', { note: 'Take a tax category' });
  await app.sleep(1.5);
  await app.click('#txtcompName', { note: 'Company' });
  await app.press('Space');
  await app.waitText('Select Agency');
  await app.sleep(1.5);
  await app.fill('xpath=//ngb-modal-window//input[@id="SearchBox" or contains(@placeholder,"Search")]', 'Others', { insideModal: true, optional: true });
  await app.sleep(2);
  await app.click('xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="Others"]', { insideModal: true, optional: true });
  await app.press('Enter');
  await app.sleep(1.5);
  await app.fill('#txtcost', COST, { note: `Cost ${COST}` });
  await app.fill('#txtratea', RATE, { note: `Sale Rate A ${RATE}` });
  await app.click('xpath=//button[contains(normalize-space(.),"Save")]', { note: 'Save the item' });
  await app.waitText('Do you want to add item Opening', { note: 'Item saved: opening stock question' });
  await app.click('#btnNo', { insideModal: true, note: 'No opening stock' });
  await app.sleep(3);
  await os.home(app);
}

/** Alt+N (bill) or Alt+C (challan): Cash Account, line 1 = item, Qty 1, Rate 100. */
async function newDocWithItem(app: App, key: 'Alt+n' | 'Alt+c', item: string): Promise<void> {
  await os.home(app);
  await app.press(key, { note: key === 'Alt+n' ? 'Sale > Bill > + (Alt+N)' : 'Sale > Challan > + (Alt+C)' });
  await app.sleep(4);
  if (await os.seen(app, 'Select Party')) await app.press('Enter', { note: 'Select Party: Cash Account' });
  await app.sleep(3);
  await app.click('xpath=(//div[@row-index="0"]//div[@col-id="itemLinkID"])[1]', { note: 'Product cell' });
  await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open Select Item' });
  await app.waitText('Select Item');
  await app.sleep(1.5);
  await app.fill('input#searchItems', item, { insideModal: true });
  await app.sleep(2.5);
  await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${item}"]`, { insideModal: true });
  await app.press('Enter', { note: `Take ${item}` });
  await app.sleep(2);
  await app.press('Control+a', { target: '#txt-quantity-0' });
  await app.fill('#txt-quantity-0', '1', { note: 'Qty 1' });
  await app.press('Enter', { target: '#txt-quantity-0' });
  await app.sleep(1);
  await app.click('#btnYes', { insideModal: true, optional: true, note: 'Negative stock question: Yes (nothing is saved)' });
  await app.assertValue('#txt-salePurchaseRate-0', String(RATE), { note: `Rate ${RATE} (Sale Rate A)` });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0' });
  await app.sleep(1);
  await app.press('Enter', { target: '#txt-discount1-0', optional: true });
  await app.sleep(2);
}

/** The text shown with the word 'Margin' on the open bill (outside windows); '' when no margin is shown. */
async function marginText(app: App): Promise<string> {
  const t = await app.page.evaluate(() => {
    const out: string[] = [];
    document.querySelectorAll('body *').forEach((e) => {
      const el = e as HTMLElement;
      if (el.closest('ngb-modal-window') || !el.getClientRects().length) return;
      const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent || '').join(' ');
      if (/margin/i.test(own)) out.push(((el.parentElement || el).innerText || '').replace(/\s+/g, ' ').trim());
    });
    return out.join(' | ');
  });
  await app.note(`Margin shown: ${t || '(none)'}`);
  return t;
}

async function closeUnsaved(app: App): Promise<void> {
  await app.press('Escape', { note: 'Esc' });
  await app.sleep(1);
  await app.click('xpath=//button[starts-with(@id,"btnEsc")]', { optional: true, note: 'Esc Close' });
  await app.sleep(1);
  await app.click('xpath=//ngb-modal-window//button[normalize-space()="Yes"]', { insideModal: true, optional: true, note: 'Close without saving: Yes' });
  await app.sleep(2);
  await os.home(app);
}

test('Show Bill wise Margin in Percentage / Amount / Both / No',
  { tag: ['@TC_CSAL_055', '@p3', '@sales', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CSAL_055', createsData: true });
  const item = os.freshName('QA_Item_Margin');

  await test.step('Precondition: item with Cost 80 and Sale rate 100', async () => {
    await app.useCompany(COMPANY);
    await createItem(app, item);
  });

  await test.step("1. Open Settings (gear icon) > Control Room > Configure, search the setting by name 'Show Bill wise Margin in' (Sale Bill settings), set Percentage and save", async () => {
    await app.setSetting(`${SETTING} = Percentage`);
  });

  await test.step('2. Open Sale > Bill > + (Create), add the item Qty 1 Rate 100', async () => {
    await newDocWithItem(app, 'Alt+n', item);
  });

  await test.step('3. Look at the margin display in the bill footer / summary area', async () => {
    const t = await marginText(app);
    expect(t, 'Percentage: a margin is shown as %').toMatch(/%/);
    // QUESTION: % on cost (25%) or on sale (20%) is not documented: either is accepted, the value is written to the log
    expect(t, 'Percentage: 25% on cost or 20% on sale').toMatch(/\b(25|20)(\.0+)?\s*%/);
    expect(t, `Percentage: margin shown only as % (no amount ${MARGIN})`).not.toContain(MARGIN);
    await app.screenshot('TC_CSAL_055_percentage');
  });

  await test.step('4. Press Esc and close without saving', async () => {
    await closeUnsaved(app);
  });

  await test.step('5. Repeat steps 1-4 with Amount, then Both, then No', async () => {
    await app.setSetting(`${SETTING} = Amount`);
    await newDocWithItem(app, 'Alt+n', item);
    let t = await marginText(app);
    expect(t, `Amount: margin shown as ${MARGIN}`).toContain(MARGIN);
    expect(t, 'Amount: no %').not.toMatch(/%/);
    await app.screenshot('TC_CSAL_055_amount');
    await closeUnsaved(app);

    await app.setSetting(`${SETTING} = Both(% and amount)`);
    await newDocWithItem(app, 'Alt+n', item);
    t = await marginText(app);
    expect(t, 'Both: the % is shown').toMatch(/%/);
    expect(t, `Both: ${MARGIN} is shown`).toContain(MARGIN);
    await app.screenshot('TC_CSAL_055_both');
    await closeUnsaved(app);

    const options = (await cr.readSetting(app.page, SETTING)).options;
    await app.note(`'Show Bill wise Margin in' options: ${options.join(' / ')}`);
    expect.soft(options, "the setting offers 'No' (sheet / registry 227 index 3)").toContain('No');
    if (options.includes('No')) {
      await app.setSetting(`${SETTING} = No`);
      await newDocWithItem(app, 'Alt+n', item);
      t = await marginText(app);
      expect(t, 'No: no margin is shown').toBe('');
      await app.screenshot('TC_CSAL_055_no');
      await closeUnsaved(app);
    }
  });

  await test.step('6. Repeat once in Sale > Challan with Amount', async () => {
    await app.setSetting('Sale Challan = Yes');
    await app.setSetting(`${SETTING} = Amount`);
    await newDocWithItem(app, 'Alt+c', item);
    const t = await marginText(app);
    expect(t, `Sale Challan follows the same setting: margin ${MARGIN}`).toContain(MARGIN);
    expect(t, 'Sale Challan with Amount: no %').not.toMatch(/%/);
    await app.screenshot('TC_CSAL_055_challan');
    await closeUnsaved(app);
  });
});
