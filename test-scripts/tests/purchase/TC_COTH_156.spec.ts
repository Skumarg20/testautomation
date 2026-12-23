// TC_COTH_156: Pur. Import header icon opens Upload Purchase Bills with Enter Data Manually and Excel File options   (P2)
// Source: test-cases/trades/common_other_e2e.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the earlier script (from the 'Ten Points' sheet).
// Selectors: header icon by its title 'Pur. Import'; Invoice No. placeholder 'F11 - Import' (backend/knowledge/
// purchase.yaml); Party Name [formcontrolname="ledgerName"], Invoice No. input[id^="txtentryNo"] (lib/purchaseSteps.ts).
// QUESTION: live 11-Dec-2026 (memory 'purchase live-run facts') the 'Pur. Import' icon opened an 'Email List' page, not
// the 'Upload Purchase Bills' popup. The spec asserts the sheet (popup over a Purchase Bill) and will fail until the
// sheet or the app is settled.
// Company: QA Billing General (the sheet's company). Test data: none.
// Not destructive: the popup and the empty bill are closed; nothing is saved.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';

const POPUP = 'xpath=//ngb-modal-window[contains(.,"Upload Purchase Bills")]';

test('Pur. Import header icon opens Upload Purchase Bills with Enter Data Manually and Excel File options → click Pur. Import → "Upload Purchase Bills" over a Purchase Bill (Party Name, Invoice No. "F11 - Import", Invoice Date, Entry Date) → Excel or CSV file, PDF file, Upload Image, Show More, OR, enter manually → Esc → empty Purchase Bill, nothing saved',
  { tag: ['@TC_COTH_156', '@p2', '@purchase', '@purchase-import'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_156', createsData: false });
  await app.useCompany('QA Billing General');
  await pur.home(app);
  const toasts = os.watchToasts(app);

  try {
    await test.step("1. Click the 'Pur. Import' icon in the header", async () => {
      await app.click('xpath=(//*[@title="Pur. Import" or normalize-space()="Pur. Import"])[1]', { note: "Header icon 'Pur. Import'" });
      await app.sleep(3);
      await app.screenshot('TC_COTH_156_after_click');
    });

    await test.step("2. Look at the screen behind the popup (Purchase Bill: Party Name, Invoice No. 'F11 - Import', Invoice Date, Entry Date)", async () => {
      await app.assertVisible('[formcontrolname="ledgerName"]', { note: 'Party Name of a Purchase Bill' });
      await app.assertVisible('input[placeholder="F11 - Import"]', { note: "Invoice No. shows 'F11 - Import'" });
      await app.assertText('Invoice Date');
      await app.assertText('Entry Date');
    });

    await test.step('3. Read the popup title and the import options', async () => {
      await app.assertVisible(POPUP, { note: "Modal 'Upload Purchase Bills'" });
      for (const opt of ['Excel or CSV file', 'PDF file', 'Upload Image', 'Show More']) {
        await app.assertVisible(`${POPUP}//*[contains(normalize-space(.),"${opt}")]`, { note: `Option '${opt}'` });
      }
      await app.assertVisible(`${POPUP}//*[normalize-space(text())="OR" or normalize-space(text())="Or"]`, { note: 'OR divider' });
      await app.assertVisible(`${POPUP}//*[contains(translate(normalize-space(.),"MANUL","manul"),"manual")]`, { note: 'After the OR divider: an option to enter data manually' });
      await app.screenshot('TC_COTH_156_popup');
    });

    await test.step('4. Close the popup with Esc / x', async () => {
      await app.press('Escape', { note: 'Esc' });
      await app.sleep(2);
      await app.assertNotVisible(POPUP, { note: 'The popup is closed' });
      // expected 3: an empty Purchase Bill stays; nothing saved
      await app.assertValue('[formcontrolname="ledgerName"]', '', { note: 'Party Name is empty' });
      await app.assertValue('input[id^="txtentryNo"]', '', { note: 'Invoice No. is empty' });
      expect(await toasts(), 'nothing saved').not.toMatch(/saved successfully/i);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
    });
  }
});
