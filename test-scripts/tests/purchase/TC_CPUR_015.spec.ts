// TC_CPUR_015: 'Series required in purchase' = No hides the Entry No. field in the purchase bill   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. New spec (the case had no script).
// Selectors: new purchase bill (pur.newPurchaseBill) and leave (pur.leaveBill) from lib/purchaseSteps.ts; the own
// Entry No. box is input[id^="txtPartyBillNo"] (backend/knowledge/purchase.yaml: 'txtentryNo is the supplier Invoice No.;
// txtPartyBillNo is the own Entry No.' - not seen live with this setting).
// Setting: Control Room 'Series required in purchase' (CR 4362) - No, then Yes (put back by the fixture).
// Company: QA Billing General (the sheet's company). Test data: none.
// Not destructive: both bills are closed with Esc + Yes, nothing is saved; a company setting is changed and put back.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';

const ENTRY_NO = 'input[id^="txtPartyBillNo"]';

/** Entry No. boxes that are shown and can be typed in. */
async function usableEntryNo(app: App): Promise<{ count: number; value: string }> {
  const boxes = app.page.locator(`${ENTRY_NO} >> visible=true`);
  const n = await boxes.count();
  let count = 0; let value = '';
  for (let i = 0; i < n; i++) {
    if (await boxes.nth(i).isEnabled().catch(() => false)) { count++; value = value || (await boxes.nth(i).inputValue().catch(() => '')); }
  }
  await app.note(`Entry No. boxes shown and enabled: ${count}${value ? ` (value ${value})` : ''}`);
  return { count, value };
}

test("'Series required in purchase' = No hides the Entry No. field in the purchase bill → No: Purchase > Bill > Create shows no usable Entry No. (only the supplier Invoice No.) → Yes: the Entry No. field is shown with the next series number → nothing saved",
  { tag: ['@TC_CPUR_015', '@p2', '@purchase', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_015', createsData: false });
  let toasts: () => Promise<string> = async () => '';

  try {
    await test.step("1. Log in, open Control Room, search 'Series', set 'Series required in purchase' = No and save (F10)", async () => {
      await app.useCompany('QA Billing General');
      await app.setSetting('Series required in purchase = No');
      toasts = os.watchToasts(app);
    });

    await test.step('2. Open Purchase > Bill and click Create (F2)', async () => {
      await pur.newPurchaseBill(app);
    });

    await test.step('3. Look at the bill header next to Entry Date for the Entry No. field', async () => {
      await app.screenshot('TC_CPUR_015_no');
      const e = await usableEntryNo(app);
      expect(e.count, 'Setting No: the Entry No. (series number) field is not shown / disabled').toBe(0);
      await app.assertVisible('input[id^="txtentryNo"]', { note: 'only the supplier Invoice No. is asked' });
    });

    await test.step('4. Press Esc (Close) and answer Yes to close the bill without saving', async () => {
      await pur.leaveBill(app);
    });

    await test.step("5. In Control Room set 'Series required in purchase' = Yes and save (F10)", async () => {
      await app.setSetting('Series required in purchase = Yes');
    });

    await test.step('6. Open Purchase > Bill > Create again and look at the header', async () => {
      await pur.newPurchaseBill(app);
      await app.screenshot('TC_CPUR_015_yes');
      const e = await usableEntryNo(app);
      expect(e.count, 'Setting Yes: the Entry No. field is shown again').toBeGreaterThan(0);
      expect(e.value, 'with the next series number').toMatch(/\d/);
    });
  } finally {
    await test.step('7. Press Esc (Close) and answer Yes to close the bill without saving', async () => {
      await app.cleanup(async () => {
        await pur.leaveBill(app);
        await os.home(app);
      });
      if (!app.failed) expect(await toasts(), 'nothing is saved').not.toMatch(/saved successfully/i);
    });
  }
});
