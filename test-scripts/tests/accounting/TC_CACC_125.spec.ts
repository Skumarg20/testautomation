// TC_CACC_125: Receipt voucher 'Voucher No. Required ?' = Yes shows the voucher number column   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run). The screen's settings
// panel is the gear #aControlRoomSetting, changed with app.formSetting (lib/app.ts: label -> its select, closed with the
// panel's close button); the voucher number column is the grid column col-id voucherNo (backend/knowledge/accounts.yaml:
// 'Voucher No' single entry column, profile isVoucherNo).
// Company: QA Billing General (the sheet's and the YAML's company).
// The screen setting is NOT a Control Room row, so the fixture does not put it back: the spec reads its value first and
// sets it back in a finally block.
// Test data: none (the receipt is only opened and closed with Esc).
// Destructive: changes a screen setting of the Receipt window (put back).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const LABEL = 'Voucher No. Required ?';
const COLUMN = '.ag-header-cell[col-id="voucherNo"]:visible';

async function newReceipt(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('receipt', { note: 'Accounting Trans. > Receipt' });
  await app.waitText('Receipt Voucher List');
  await app.sleep(3);
  await app.press('F2', { note: 'Create' });
  await app.sleep(3);
  await app.waitText('Receipt Voucher');
}

/** The value the gear panel shows for LABEL now (the panel is opened and closed again). */
async function readScreenSetting(app: App): Promise<string> {
  await app.click('#aControlRoomSetting', { note: 'Settings (gear) icon' });
  const sel = app.page.locator(`xpath=//*[normalize-space(text())="${LABEL}"]/ancestor::*[.//select][1]//select`).first();
  if (!(await sel.isVisible().catch(() => false))) await app.clickText('Advance Setting', { optional: true });
  await sel.waitFor({ state: 'visible', timeout: 8000 });
  const v = await sel.evaluate((e) => { const x = e as HTMLSelectElement; return x.options[x.selectedIndex] ? x.options[x.selectedIndex].text.trim() : ''; });
  await app.page.evaluate(`() => { const b = [...document.querySelectorAll('button.itemcontrolClose')].find(e => {
    const r = e.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= window.innerWidth; }); if (b) b.click(); }`);
  await app.sleep(1);
  await app.note(`${LABEL} is ${v}`);
  return v;
}

test("Receipt voucher 'Voucher No. Required ?' = Yes shows the voucher number column",
  { tag: ['@TC_CACC_125', '@p3', '@accounting', '@voucher'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_125', createsData: false });
  let original = '';

  await test.step('1. Log in and open the company QA Billing General', async () => {
    await app.useCompany('QA Billing General');
  });

  await test.step("2. Open Accounting Trans. > Receipt ('Receipt Voucher List') and click Create", async () => {
    await newReceipt(app);
  });

  try {
    await test.step('3. Click the Settings (gear) icon of the Receipt Voucher window', async () => {
      original = await readScreenSetting(app);
    });

    await test.step(`4. Set '${LABEL}' = Yes and press Esc`, async () => {
      await app.formSetting(`${LABEL} = Yes`);
      await app.press('Escape', { optional: true, ifText: LABEL, note: 'Esc' });
      await app.sleep(1.5);
    });

    await test.step('5. Look at the receipt entry for a Voucher No. column', async () => {
      await newReceipt(app);
      await app.screenshot('TC_CACC_125_yes');
      expect(await app.page.locator(COLUMN).count(), 'with Yes the Voucher No. column is shown in the receipt').toBeGreaterThan(0);
    });

    await test.step(`6. Open Settings again, set '${LABEL}' = No, press Esc`, async () => {
      await app.formSetting(`${LABEL} = No`);
      await app.press('Escape', { optional: true, ifText: LABEL, note: 'Esc' });
      await app.sleep(1.5);
    });

    await test.step('7. Look at the receipt entry again', async () => {
      await newReceipt(app);
      await app.screenshot('TC_CACC_125_no');
      expect(await app.page.locator(COLUMN).count(), 'with No the Voucher No. column is hidden').toBe(0);
    });
  } finally {
    // runs also after a failed step (app.cleanup): the screen setting is put back
    await app.cleanup(async () => {
      if (original) {
        await newReceipt(app);
        await app.formSetting(`${LABEL} = ${original}`, { note: `put the screen setting back to ${original}` });
      }
      await os.home(app);
    });
  }
});
