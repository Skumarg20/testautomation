// TC_GARM_039: Predefine parameter accepts only listed values in the purchase variant window   (P2)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet (no script before).
// Company: QA Garment ('Parameters wise Inventory' is on in this company; not touched).
// Test data the script makes itself: a NEW supplier (QA_Supp_GARM_039_<time>, created from 'Select Party') and a fresh
// Invoice No. The item is the QA data item QA_Shirt of group QA_Garment.
// QUESTION: the sheet's item has Size predefined S, M, L only; the QA data group QA_Garment also has XL
// (backend/config/qa_data.json 'QA Garment', variant 11110004 White/XL). The sheet's list S, M, L is asserted, so this
// test fails on XL until the sheet says which group / list is meant.
// Selectors: the 'Selected Product' window was never recorded on the purchase side; Size = the 1st select of row 1 (as
// lib/barcodeSteps.garmentPurchase). TODO live.
// Destructive: no (the bill is closed without saving).
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';
import * as td from '../../lib/testData';

const SHIRT = 'QA_Shirt';
const WIN = '//ngb-modal-window[contains(.,"Selected Product")]';
const SIZE = `xpath=(${WIN}//div[@row-index="0"]//select)[1]`;

test('Predefine parameter accepts only listed values in the purchase variant window',
  { tag: ['@TC_GARM_039', '@p2', '@purchase', '@garment'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_039', createsData: false });
  const supplier = os.freshName('QA_Supp_GARM_039');
  const inv = os.freshName('G039').replace('_', '-');

  try {
    await app.useCompany('QA Garment');

    await test.step('1. Open Purchase > Bill (+), supplier QA_Supplier', async () => {
      await pur.newPurchaseBill(app);
      await td.pickOrCreateSupplier(app, supplier);
      await pur.billHeader(app, inv);
    });

    await test.step('2. Product Enter, pick the item, Enter', async () => {
      await app.press('Space', { target: '#txt-itemLinkID-0', optional: true, unlessText: 'Select Item', note: 'Open the item list on line 1' });
      await app.waitText('Select Item');
      await app.fill('input#searchItems', SHIRT, { insideModal: true });
      await app.sleep(2.5);
      await app.press('Enter', { target: 'input#searchItems' });
      await app.waitText('Selected Product', { note: "'Selected Product' window" });
      await app.sleep(1.5);
    });

    await test.step('3. Open the Size dropdown and read the options', async () => {
      await app.assertVisible(SIZE, { note: 'Size dropdown' });
      const options = (await app.page.locator(SIZE).first().locator('option').allInnerTexts())
        .map((o) => o.trim()).filter((o) => o && !/^(select|--)/i.test(o));
      await app.note(`Size options: ${options.join(', ')}`);
      expect(options.sort(), 'Only S, M, L can be chosen').toEqual(['L', 'M', 'S']);
    });

    await test.step('4. Try to type XXL in Size', async () => {
      await app.click(SIZE, { insideModal: true });
      for (const ch of 'XXL') await app.press(ch, { note: `Type ${ch} in Size` });
      await app.press('Tab');
      await app.sleep(1);
      const kept = await app.page.locator(SIZE).first().evaluate((el) => {
        const s = el as HTMLSelectElement;
        return s.selectedIndex >= 0 ? (s.options[s.selectedIndex].text || '').trim() : '';
      }).catch(() => '');
      await app.note(`Size after typing XXL: ${JSON.stringify(kept)}`);
      expect(kept, 'XXL cannot be entered / is not kept').not.toBe('XXL');
      expect(await app.page.locator(SIZE).first().locator('option', { hasText: /^\s*XXL\s*$/ }).count(), 'XXL is not an option').toBe(0);
    });

    await test.step('5. Close without saving', async () => {
      await pur.leaveBill(app);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      await os.home(app);
    });
  }
});
