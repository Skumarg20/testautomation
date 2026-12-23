// TC_CACC_053: Outstanding party wise / ledger wise export to Excel and PDF does not return Bad Request   (P2)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). KB: support:cluster:reports_print:none:0 (BAD REQUEST on ledger wise payable and outstanding
// exports), careportal:307967 (Party Wise option; Excel / PDF icons).
// Test data the script makes itself: a NEW Bill-By-Bill debtor (QA_Party_CACC_053_<time>) with a pending credit sale bill of
// 1,000, and a NEW supplier (QA_Supp_CACC_053_<time>) with a pending purchase bill of 1,000 (outstandingMoreSteps.purchaseBill,
// which creates the supplier from its Select Party window) - in place of the shared QA_Party_Debtor / QA_Supplier_Reg. Each
// export must hold the own party / supplier.
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's QA Billing General). Payable list route
// /partymaster/outstanding-payable-report (FE_OS_041, live).
// TODO live: the 'Party Wise' option of the receivable list and the Excel / PDF icons of each list.
// Destructive: creates two ledgers, one sale bill and one purchase bill in the QA company (kept).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import * as fs from 'node:fs';
import * as path from 'node:path';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';
import * as rs from '../../lib/outstandingReportSteps';

// ---------------------------------------------------------------- local helpers
/** Text of an exported file: Excel (.xlsx) and PDF through rs.fileText (openpyxl / pypdf); an HTML '.xls' (the app's
 *  usual Excel, backend/knowledge/e2e_specs/notifications-export.md) and CSV as plain text, tags removed. */
function exportText(file: string): string {
  if (!file || !fs.existsSync(file)) return '';
  const buf = fs.readFileSync(file);
  const head = buf.subarray(0, 4).toString('latin1');
  if (head.startsWith('%PDF') || head.startsWith('PK')) return rs.fileText(file);
  return buf.toString('utf-8').replace(/<\/(tr|p|h\d|div)>/gi, '\n').replace(/<\/t[dh]>/gi, ' | ').replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/[ \t]+/g, ' ');
}

type Exported = { file: string; text: string; said: string; popup: boolean };

/**
 * Click the report's toolbar icon `kind` (Excel / PDF / Print) and get its result. A 'Print Configuration' window
 * (ledger-type reports, notifications-export.md) is answered with its Print button. Excel = the downloaded file; PDF /
 * Print = the PDF the app fetches (POST Common/GetReportData, shown in a new tab) or a download. Throws when nothing
 * comes. TODO live: the icon titles of this report.
 */
async function exportAs(app: App, kind: 'Excel' | 'PDF' | 'Print'): Promise<Exported> {
  const page = app.page;
  const toasts = os.watchToasts(app);
  const dir = path.join(app.outDir, 'downloads');
  fs.mkdirSync(dir, { recursive: true });
  let file = '';
  let popup = false;
  let failedReq = '';
  const onDownload = async (d: import('@playwright/test').Download) => {
    const f = path.join(dir, `${Date.now()}_${d.suggestedFilename()}`);
    await d.saveAs(f).catch(() => undefined);
    file = f;
  };
  const onResponse = async (r: import('@playwright/test').Response) => {
    if (!/GetReportData|Export|Pdf/i.test(r.url()) || r.request().method() !== 'POST') return;
    if (r.status() >= 400) { failedReq = `${r.status()} ${r.url()}`; return; }
    const body = await r.body().catch(() => null);
    if (body && body.subarray(0, 4).toString('latin1') === '%PDF') {
      const f = path.join(dir, `${Date.now()}_${kind}.pdf`);
      fs.writeFileSync(f, body);
      if (!file) file = f;
    }
  };
  const onPage = async (p: import('@playwright/test').Page) => { popup = true; await p.waitForTimeout(3000); await p.close().catch(() => undefined); };
  page.on('download', onDownload);
  page.on('response', onResponse);
  page.context().on('page', onPage);
  try {
    const icon = kind === 'Print'
      ? 'xpath=//*[(@title="Print" or @ngbtooltip="Print" or @mattooltip="Print" or contains(@class,"fa-print")) and not(ancestor::ngb-modal-window)]'
      : `xpath=//*[(normalize-space(.)="${kind}" or @title="${kind}" or @ngbtooltip="${kind}" or @mattooltip="${kind}") and (self::a or self::button or self::span or self::img or self::i) and not(ancestor::ngb-modal-window)]`;
    await app.click(icon, { note: `${kind} icon` });
    for (let t = 0; t < 120 && !file && !popup && !failedReq; t++) {
      if (await page.locator('xpath=//ngb-modal-window[contains(.,"Print Configuration")]//button[normalize-space()="Print"]').isVisible().catch(() => false)) {
        await app.click('xpath=//ngb-modal-window[contains(.,"Print Configuration")]//button[normalize-space()="Print"]', { insideModal: true, note: 'Print Configuration: Print' });
      }
      await page.waitForTimeout(500);
    }
    // a PDF tab may come a moment before its data: wait a little for the file
    for (let t = 0; t < 10 && !file && !failedReq && kind !== 'Excel'; t++) await page.waitForTimeout(500);
  } finally {
    page.off('download', onDownload);
    page.off('response', onResponse);
    page.context().off('page', onPage);
  }
  const said = `${await toasts()}${failedReq ? ` | request failed: ${failedReq}` : ''}`;
  const text = exportText(file);
  await app.note(`${kind}: file ${file || '(none)'}, new tab ${popup}, app said '${said}', text: ${text.slice(0, 400).replace(/\s+/g, ' ')}`);
  if (!file && !popup) throw new Error(`${kind}: no file and no new tab came. App said: ${said || '(nothing)'}`);
  return { file, text, said, popup };
}

/** Excel and PDF of the open list: the Excel downloads and holds `name`, the PDF opens; no Bad Request / error anywhere. */
async function bothExports(app: App, where: string, name: string): Promise<void> {
  const x = await exportAs(app, 'Excel');
  expect(x.file, `${where}: the Excel file downloads`).toBeTruthy();
  expect(x.text, `${where}: the Excel holds ${name}`).toContain(name);
  expect(x.said, `${where} Excel: no 'Bad Request' message or error toast`).not.toMatch(/bad\s*request|error|failed/i);
  const p = await exportAs(app, 'PDF');
  expect(p.popup || /\.pdf$/i.test(p.file), `${where}: the PDF opens`).toBe(true);
  expect(p.said, `${where} PDF: no 'Bad Request' message or error toast`).not.toMatch(/bad\s*request|error|failed/i);
  expect(await os.seen(app, 'Bad Request'), `${where}: no 'Bad Request' on the screen`).toBe(false);
}
// ---------------------------------------------------------------- end of local helpers

test('Outstanding party wise / ledger wise export to Excel and PDF does not return Bad Request',
  { tag: ['@TC_CACC_053', '@p2', '@reports', '@outstanding', '@export'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_053', createsData: true });
  const party = os.freshName('QA_Party_CACC_053');
  const supplier = os.freshName('QA_Supp_CACC_053');

  // precondition data
  await app.useCompany(os.COMPANY);
  await os.saleBill(app, party, 1000, { create: true });
  await om.purchaseBill(app, supplier, os.freshName('QAINV').replace(/^QAINV_/, 'QA'), 1000);

  await test.step('1. Open Report > Outstanding Report > Receivable > Ledger Wise (Accounts tab)', async () => {
    await rs.openReport(app, 'receivable');
  });

  await test.step("2. Press Enter on the filter (F7 'Show All Ledger' if the list is empty)", async () => {
    expect(await rs.findParty(app, party), `${party} is in the Receivable list`).toBe(true);
    await app.fill('input#SearchBox >> visible=true', '', { note: 'Clear the search: the whole list is exported' });
    await app.sleep(2.5);
  });

  await test.step("3-4. Click 'Excel' and wait for the download; click 'PDF' and wait for it to open", async () => {
    await bothExports(app, 'Receivable ledger wise', party);
  });

  await test.step("5. Click 'Party Wise' on the right side, then click Excel and PDF again", async () => {
    await app.click('xpath=//*[(self::button or self::a or self::span or self::label) and contains(normalize-space(.),"Party Wise")][not(ancestor::nav)][not(ancestor::ngb-modal-window)]', { note: 'Party Wise' });
    await app.sleep(5);
    await app.screenshot('TC_CACC_053_partywise');
    await bothExports(app, 'Receivable party wise', party);
  });

  await test.step('6. Repeat Excel and PDF on Report > Outstanding Report > Payable > Ledger Wise', async () => {
    await os.home(app);
    await app.goto('/partymaster/outstanding-payable-report');
    await app.waitText('Outstanding Payable Report');
    await app.sleep(4);
    await bothExports(app, 'Payable ledger wise', supplier);
  });

  await os.home(app);
});
