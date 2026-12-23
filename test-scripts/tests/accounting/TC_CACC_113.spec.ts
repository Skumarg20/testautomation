// TC_CACC_113: M.R Required In Receipt = Yes shows the M.R. box and picker in receipt   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run); the M.R. box is
// [formcontrolname="mrName"] (backend/knowledge/accounts.yaml: header label 'M.R', autocomplete, setting 4403).
// Company: QA Chemist (the sheet's and the YAML's company).
// Control Room 'M.R Required In Receipt?' (select#ddl4403) is set to Yes, then No; the fixture puts it back after the test.
// Test data: none is saved. The sheet's M.R. QA_MR_1 cannot be made by the script (the M.R. master's screen is not in
// the knowledge base, backend/knowledge/INDEX.md): the picker is checked to open and list M.R.s, and QA_MR_1 is taken
// when it is listed. QUESTION: which screen creates an M.R. (so the script can make QA_MR_1 itself)?
// Destructive: changes a Control Room setting (put back); the receipts are left unsaved (Esc).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const MR = '[formcontrolname="mrName"]';
const MR_NAME = 'QA_MR_1';

async function newReceipt(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('receipt', { note: 'Accounting Trans. > Receipt' });
  await app.waitText('Receipt Voucher List');
  await app.sleep(3);
  await app.press('F2', { note: 'Create (F2)' });
  await app.sleep(3);
  await app.waitText('Receipt Voucher');
}

test('M.R Required In Receipt = Yes shows the M.R. box and picker in receipt',
  { tag: ['@TC_CACC_113', '@p2', '@accounting', '@voucher'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_113', createsData: false });
  await app.useCompany('QA Chemist');
  await app.setSetting('M.R Required In Receipt? = Yes');

  await test.step("1-2. Open Accounting Trans. > Receipt (or press Alt+R); the 'Receipt Voucher List' window opens; Click Create (or press F2) to open a new receipt", async () => {
    await newReceipt(app);
  });

  await test.step("3. In Receipt Mode press Space, pick 'Cash Account' and press Enter", async () => {
    await app.press('Enter', { note: 'Receipt Mode: Cash Account (the default), Enter' });
    await app.sleep(1.5);
  });

  await test.step('4. Look for the M.R. field on the receipt', async () => {
    await app.screenshot('TC_CACC_113_yes');
    expect(await app.page.locator(`${MR}:visible`).count(), 'With Yes an M.R. field is shown').toBeGreaterThan(0);
  });

  await test.step(`5. Open its picker and select ${MR_NAME}`, async () => {
    await app.click(MR, { note: 'M.R. box' });
    await app.press('Space', { target: MR, note: 'Open the M.R. picker' });
    await app.sleep(2);
    const picker = app.page.locator('ngb-modal-window:visible, ngb-typeahead-window:visible, [role=listbox]:visible');
    await picker.first().waitFor({ state: 'visible', timeout: 8000 }).catch(() => undefined);
    await app.screenshot('TC_CACC_113_picker');
    expect(await picker.count(), 'With Yes the M.R. field has a picker').toBeGreaterThan(0);
    const listed = await app.page.locator(`xpath=(//ngb-modal-window | //ngb-typeahead-window | //*[@role="listbox"])//*[normalize-space()="${MR_NAME}"]`).count();
    if (listed) {
      await app.click(`xpath=((//ngb-modal-window | //ngb-typeahead-window | //*[@role="listbox"])//*[normalize-space()="${MR_NAME}"])[1]`, { insideModal: true, note: `M.R. ${MR_NAME}` });
      await app.press('Enter', { optional: true, ifText: 'Search', note: 'Take it' });
      await app.sleep(1.5);
      await app.assertValue(MR, MR_NAME, { note: `M.R. is ${MR_NAME}` });
    } else {
      // QUESTION: QA_MR_1 is not in this company and the script cannot create it (see the header)
      await app.note(`${MR_NAME} is not offered in the M.R. picker of QA Chemist: the picker itself was checked`);
    }
  });

  await test.step('6. Press Esc without saving', async () => {
    await os.home(app);
  });

  await test.step('7. Set the setting to No and open a new receipt', async () => {
    await app.setSetting('M.R Required In Receipt? = No');
    await newReceipt(app);
    await app.press('Enter', { note: 'Receipt Mode: Cash Account' });
    await app.sleep(1.5);
    await app.screenshot('TC_CACC_113_no');
    expect(await app.page.locator(`${MR}:visible`).count(), 'With No the M.R. field is not shown').toBe(0);
  });

  await os.home(app);
});
