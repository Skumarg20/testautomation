// TC_CHEM_201: Chemist sale header hides Party No. / Invoice Date and shows Doctor mobile/name   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026: the old AI script (never run) searched the whole page for each word; this one reads the label
// texts of the bill header only (outside the item grid and any window).
// Test data: none (an empty bill is opened and closed in each company).
// Not destructive: nothing is saved (Esc + Yes).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as id from '../../lib/invoiceDesign';

/** Every visible leaf text of the bill page outside the item grid and windows (the header labels). */
async function headerText(app: App): Promise<string> {
  return String(await app.page.evaluate(() => [...document.querySelectorAll('label, span, div, th')]
    .filter((e) => e.children.length === 0 && (e as HTMLElement).getClientRects().length && !e.closest('ngb-modal-window, .ag-root'))
    .map((e) => ((e as HTMLElement).innerText || '').trim()).filter(Boolean).join(' | ')));
}

async function newBill(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('sale_bill', { note: 'Sale > Bill > Create (F2)' });
  await app.click('xpath=//input[contains(@class,"mydate")]', { note: 'Bill Date (closes Set Transaction Preferences)' });
  await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close Select Party (only the header is read)' });
  await app.sleep(3);
}

test('Chemist sale header hides Party No. / Invoice Date and shows Doctor mobile/name → QA Chemist: new Sale Bill → no Party No., no Invoice Date; Patient Mob./ID, Patient Name, Doctor Mob./ID, Doctor Name shown → QA Pharma Distribution: Party No. and Invoice Date shown; no Doctor Mob./ID / Doctor Name',
  { tag: ['@TC_CHEM_201', '@p2', '@sales', '@chemist'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_201', createsData: false });

  try {
    await test.step('1. Select company QA Chemist', async () => {
      await app.useCompany('QA Chemist');
    });

    await test.step('2. Open Sale > Bill and press F2 (or click Create): a new Sale Bill tab opens with Party Name = Cash Account', async () => {
      await newBill(app);
    });

    await test.step('3. Read the header fields', async () => {
      if (app.failed) return;
      const h = await headerText(app);
      await app.note(`QA Chemist bill header: ${h.slice(0, 600)}`);
      expect.soft(h, "QA Chemist: no 'Party No.'").not.toMatch(/Party No\.?/i);
      expect.soft(h, "QA Chemist: no 'Invoice Date'").not.toMatch(/Invoice Date/i);
      expect.soft(h, 'QA Chemist: Patient Mob./ID shown').toMatch(/Patient Mob\.?\s*\/?\s*ID/i);
      expect.soft(h, 'QA Chemist: Patient Name shown').toMatch(/Patient Name/i);
      expect.soft(h, 'QA Chemist: Doctor Mob./ID shown').toMatch(/Doctor Mob\.?\s*\/?\s*ID/i);
      expect.soft(h, 'QA Chemist: Doctor Name shown').toMatch(/Doctor Name/i);
    });

    await test.step('4. Press Esc to close the bill and answer No / Discard so nothing is saved', async () => {
      await id.leaveSaleBill(app);
    });

    await test.step('5. Switch company to QA Pharma Distribution', async () => {
      await app.useCompany('QA Pharma Distribution');
    });

    await test.step('6. Open Sale > Bill, F2, read the header fields', async () => {
      await newBill(app);
      if (app.failed) return;
      const h = await headerText(app);
      await app.note(`QA Pharma Distribution bill header: ${h.slice(0, 600)}`);
      expect.soft(h, "QA Pharma Distribution: 'Party No.' shown").toMatch(/Party No\.?/i);
      expect.soft(h, "QA Pharma Distribution: 'Invoice Date' shown").toMatch(/Invoice Date/i);
      expect.soft(h, 'QA Pharma Distribution: no Doctor Mob./ID').not.toMatch(/Doctor Mob/i);
      expect.soft(h, 'QA Pharma Distribution: no Doctor Name').not.toMatch(/Doctor Name/i);
      expect(test.info().errors, 'every header expectation of the sheet holds').toHaveLength(0);
    });
  } finally {
    await app.cleanup(async () => {
      await test.step('7. Press Esc to close the bill and answer No / Discard so nothing is saved', async () => {
        await id.leaveSaleBill(app);
        await os.home(app);
      });
    });
  }
});
