// TC_CACC_098: Receipt list opens with Alt+R and Create starts a new receipt   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Spec rewritten over the old AI script (never run).
// Company: QA GST Billing General (os.COMPANY; the YAML's use_company). Reads only, nothing is saved.
// QUESTION: lib/outstandingSteps.ts receiptTo (seen live) presses Alt+R and goes straight on with the Receipt Mode of a NEW
// receipt, which suggests Alt+R opens the voucher, not the list. The sheet's 'Receipt Voucher List' is asserted as written.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

/** The focused box now: its id and value (the voucher's Mode box has no id known from a live run). */
async function focused(app: App): Promise<{ id: string; value: string; inLine: boolean }> {
  return app.page.evaluate(() => {
    const e = document.activeElement as HTMLInputElement | null;
    return { id: e?.id || '', value: String(e?.value ?? ''), inLine: !!e && (/ledgerLinkID/.test(e.id || '') || !!e.closest('[col-id="ledgerLinkID"]')) };
  });
}

test("Receipt list opens with Alt+R and Create starts a new receipt → dashboard → Alt+R: 'Receipt Voucher List' → Create → new empty receipt, Receipt Mode ready → Esc",
  { tag: ['@TC_CACC_098', '@p3', '@accounting', '@voucher'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_098', createsData: true });

  await test.step("1. From the dashboard press Alt+R", async () => {
    await app.useCompany(os.COMPANY);
    await os.home(app);
    await app.press('Alt+r', { note: 'Alt+R' });
    await app.sleep(4);
  });

  await test.step("2. Read the window title", async () => {
    await app.screenshot('TC_CACC_098_alt_r');
    expect(await os.seen(app, 'Receipt Voucher List'), "'Receipt Voucher List' window opens on Alt+R").toBe(true);
  });

  await test.step("3. Click Create", async () => {
    await app.click('role=button:Create/F2', { note: 'Create' });
    await app.sleep(3);
    await app.waitText('Receipt Voucher');
    expect(await os.seen(app, 'Receipt Voucher List'), 'a receipt form, not the list').toBe(false);
    expect((await app.page.locator('xpath=(//div[@row-index="0"]//div[@col-id="ledgerLinkID"])[1]').innerText().catch(() => '')).trim(), 'the new receipt is empty (no account)').toBe('');
    const f = await focused(app);
    await app.note('Focused box on the new receipt: ' + JSON.stringify(f));
    expect(f.id !== '' || f.value !== '', 'Receipt Mode is ready for input (a box has the focus)').toBe(true);
    expect(f.inLine, 'the focus is on Receipt Mode, not yet on the account line').toBe(false);
  });

  await test.step("4. Press Esc to close without saving", async () => {
    await os.leave(app);   // Esc without saving
  });


});
