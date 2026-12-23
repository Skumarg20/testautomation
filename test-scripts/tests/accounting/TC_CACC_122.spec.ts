// TC_CACC_122: Is double entry required = Yes shows the Single / Double entry choice in vouchers   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. Replaces the old AI script (never run), whose screens it reuses
// (Payment / Receipt Voucher List -> F2, texts 'Single Entry' / 'Double Entry'); the Dr/Cr grid is the column
// col-id creditOrDebit (backend/knowledge/accounts.yaml: 'Cr/Dr' hidden in single entry).
// Company: QA Billing General (the sheet's and the YAML's company).
// Control Room 'Is double entry required' (select#ddl3455) is set to Yes, then No; the fixture puts it back after the test.
// Test data: none (the vouchers are only opened and closed with Esc).
// Destructive: changes a Control Room setting (put back); nothing is saved.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const DRCR = '.ag-header-cell[col-id="creditOrDebit"]:visible, [col-id="creditOrDebit"]:visible';

async function newVoucher(app: App, kind: 'payment' | 'receipt', title: string): Promise<void> {
  await os.home(app);
  await app.openScreen(kind, { note: `Accounting Trans. > ${title}` });
  await app.waitText(`${title} Voucher List`);
  await app.sleep(3);
  await app.press('F2', { note: 'Create (F2)' });
  await app.sleep(3);
  await app.waitText(`${title} Voucher`);
}

/** With Yes: the choice is shown and Double Entry opens the Dr/Cr grid. */
async function choiceShown(app: App, title: string): Promise<void> {
  expect(await os.seen(app, 'Single Entry'), `${title} shows Single Entry`).toBe(true);
  expect(await os.seen(app, 'Double Entry'), `${title} shows Double Entry`).toBe(true);
  await app.clickText('Double Entry', { exact: true, note: 'Choose Double Entry' });
  await app.sleep(2);
  await app.screenshot(`TC_CACC_122_${title}_double`);
  expect(await app.page.locator(DRCR).count(), `${title}: Double Entry opens the Dr/Cr grid`).toBeGreaterThan(0);
}

/** With No: no choice, the default single entry form (no Dr/Cr column). */
async function noChoice(app: App, title: string): Promise<void> {
  await app.screenshot(`TC_CACC_122_${title}_no`);
  expect(await os.seen(app, 'Double Entry'), `${title}: no Single / Double Entry choice`).toBe(false);
  expect(await app.page.locator(DRCR).count(), `${title} opens in the single entry form (no Dr/Cr column)`).toBe(0);
  expect(await app.page.locator('#txt-ledgerLinkID-0, [row-index="0"] [col-id="ledgerLinkID"]').count(), `${title} form is open`).toBeGreaterThan(0);
}

test('Is double entry required = Yes shows the Single / Double entry choice in vouchers',
  { tag: ['@TC_CACC_122', '@p2', '@accounting', '@voucher'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_122', createsData: false });

  await test.step('1. Log in and open the company QA Billing General', async () => {
    await app.useCompany('QA Billing General');
  });

  await test.step('2. Set Control Room > Is double entry required = Yes, F10', async () => {
    await app.setSetting('Is double entry required = Yes');
  });

  await test.step('3-4. Open Accounting Trans. > Payment > Create (F2); look at the top of the voucher for a Single Entry / Double Entry choice', async () => {
    await newVoucher(app, 'payment', 'Payment');
    await choiceShown(app, 'Payment');
  });

  await test.step('5. Esc; open Accounting Trans. > Receipt > Create and look for the same choice', async () => {
    await newVoucher(app, 'receipt', 'Receipt');
    await choiceShown(app, 'Receipt');
  });

  await test.step('6. Esc; set Is double entry required = No, F10', async () => {
    await os.home(app);
    await app.setSetting('Is double entry required = No');
  });

  await test.step('7. Open Payment > Create and Receipt > Create again and look for the choice', async () => {
    await newVoucher(app, 'payment', 'Payment');
    await noChoice(app, 'Payment');
    await newVoucher(app, 'receipt', 'Receipt');
    await noChoice(app, 'Receipt');
  });

  await os.home(app);
});
