// TC_UTIL_093: Report > Share > WhatsApp (GetMediaLink route-mocked to return a fake id), then Close the "Share on Whatsapp" dialog   (P1; NE-27)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: a NEW ledger QA_Exp_UTIL093_<time> with one voucher on it, so nobody else changes
// its rows: made on the proven path (Create/F2 in a sale bill's Select Party, lib/outstandingSteps.createParty) with a
// credit sale bill of 1,000.00 (QA_Item_Exempt, 0% GST; lib/outstandingSteps.saleBill, live FE_OS_004), in place of the
// sheet's expense + bank ledgers with a Payment and a Receipt voucher (those screens are not recorded live). The bill is
// deleted at the end; the ledger is kept.
// Common/GetMediaLink is answered by the test with a fake id (sheet: "the automated run stubs Common/GetMediaLink"), and
// the test checks its stub answered. NO number is typed and Share is never pressed; delivery calls are refused anyway.
// Ledger report: Master > Ledger (Alt+L, 'Ledger Master'), search, double click (reports/TC_RPT_032 helpers).
// Known live result (ai-projects D5, 12-Oct-2026): the ledger report's What's App > PDF showed "Module Is Under
// Development" and no dialog: if so this test FAILS at the dialog check, and the toast is in the log (record D5).
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's QA Garment, "any QA company works").
// Destructive: creates a ledger and a sale bill (bill deleted at the end), only in the QA company.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import type { Route } from '@playwright/test';
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

// ---------------------------------------------------------------- local helpers: report Share (chunk utilities_03, 16-Dec-2026, NOT run)
// Share menu of a report toolbar (ai-projects e2e_specs/notifications-export.md, ledger report seen live 12-Oct-2026):
// "Share" -> What's App (submenu PDF) / Email (Excel, PDF) / SMS. WhatsApp first uploads the file (POST Common/GetMediaLink)
// and, with no contact, opens "Share on Whatsapp" (label "WhatsApp Number", input#mobileno, Close #btnEsc, Share
// button[title="Share"] F10) (code Common.service.ts:4397-4423, transactionsms-qr.component.html:419-436).
// TODO live: the Share icon is found by its title / tooltip 'Share' (as reports/TC_RPT_032); submenu entries by their text.
// SAFETY: every request that would deliver a message (WhatsApp send, /api/SendMessage, Template/SendEmailPdfExcel,
// SendBulkSMS) is refused (aborted) and counted while the test runs; nothing is ever typed in a number / address box.
const SHARE = 'xpath=(//*[(@title="Share" or @ngbtooltip="Share" or normalize-space()="Share") and not(ancestor::ngb-modal-window)])[1]';
const WHATSAPP = `xpath=(//*[normalize-space()="What's App" or normalize-space()="WhatsApp" or normalize-space()="Whatsapp"][not(ancestor::ngb-modal-window)])[last()]`;
const EMAIL = 'xpath=(//*[normalize-space()="Email" or normalize-space()="E-mail"][not(ancestor::ngb-modal-window)])[last()]';
const SUB_PDF = (menu: string) => `${menu}/following::*[normalize-space()="PDF"][1]`;
const MEDIA = (u: URL) => /common\/getmedialink/i.test(u.pathname);
const DELIVERY = (u: URL) => /sendwhatsapp|\/api\/sendmessage|sendemailpdfexcel|sendbulksms/i.test(u.href);

/** Refuse (abort) and record every delivery request; returns the record and the remover. */
async function blockDelivery(app: App): Promise<{ sent: string[]; off: () => Promise<void> }> {
  const sent: string[] = [];
  const handler = async (route: Route) => {
    sent.push(`${route.request().method()} ${route.request().url()}`);
    console.log(`  [blocked] ${route.request().method()} ${route.request().url()} (no real WhatsApp / SMS / e-mail from tests)`);
    return route.abort();
  };
  await app.page.route(DELIVERY, handler);
  // a service worker would send them past the route (ai-projects N5): unregister it and reload (ends on the Dashboard)
  await app.page.evaluate(async () => {
    const sw = navigator.serviceWorker;
    if (sw) for (const r of await sw.getRegistrations()) await r.unregister();
  }).catch(() => undefined);
  await app.reload({ note: 'Reload: the page is no longer served by the service worker' });
  await os.home(app);
  return { sent, off: async () => { await app.page.unroute(DELIVERY, handler).catch(() => undefined); } };
}

/**
 * Answer Common/GetMediaLink (the upload of the shared file) from the test with `data` as Data. A service worker would
 * answer before the route (ai-projects N5): it is unregistered and the page reloaded (ends on the Dashboard). Returns the count of answered calls and the remover.
 */
async function stubMedia(app: App, data: string): Promise<{ hits: () => number; off: () => Promise<void> }> {
  let n = 0;
  const handler = async (route: Route) => {
    n += 1;
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ Data: data, status: { status: '1' } }) });
  };
  await app.page.route(MEDIA, handler);
  await app.page.evaluate(async () => {
    const sw = navigator.serviceWorker;
    if (sw) for (const r of await sw.getRegistrations()) await r.unregister();
  }).catch(() => undefined);
  await app.reload({ note: 'Reload: the page is no longer served by the service worker' });
  await os.home(app);
  return { hits: () => n, off: async () => { await app.page.unroute(MEDIA, handler).catch(() => undefined); } };
}

/** Share -> `menu` (hovered) -> PDF. */
async function sharePdf(app: App, menu: string, name: string): Promise<void> {
  await app.click(SHARE, { note: 'Share (toolbar)' });
  await app.sleep(1);
  await app.hover(menu, { note: name });
  await app.sleep(1);
  await app.click(SUB_PDF(menu), { note: `${name} > PDF` });
  await app.sleep(4);
}

/** The app's messages since the page load (the fixture's toast recorder, lib/js.ts TOAST_JS). */
async function appToasts(app: App): Promise<string> {
  return ((await app.page.evaluate(() => ((window as unknown as { __mbToasts?: { t: string }[] }).__mbToasts || []).map((x) => x.t)).catch(() => [])) as string[]).join(' | ');
}

/** Master > Ledger (Alt+L) -> search -> double click the name: the report 'Ledger : <name>' is open. */
async function openLedgerReport(app: App, name: string): Promise<void> {
  await os.home(app);
  await app.press('Alt+l', { note: 'Master > Ledger (Alt+L)' });
  await app.waitText('Ledger Master');
  await app.sleep(2);
  await app.fill('input[placeholder="Search here.."] >> visible=true', name, { note: `Search ${name}` });
  await app.sleep(3);
  await app.dblclick(`xpath=(//div[contains(@class,"ag-row")]//div[@col-id="LedgerName"][normalize-space()="${name}"])[1]`, { note: `Ledger report of ${name}` });
  await app.page.waitForURL(/report\/ledger/i, { timeout: 30000 });
  await app.sleep(4);
}

const DIALOG = 'xpath=//ngb-modal-window[.//*[contains(normalize-space(),"Share on Whatsapp")]]';

test('Report > Share > WhatsApp (GetMediaLink route-mocked to return a fake id), then Close the "Share on Whatsapp" dialog',
  { tag: ['@TC_UTIL_093', '@p1', '@utilities', '@share'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_093', createsData: true });
  const page = app.page;
  const ledger = os.freshName('QA_Exp_UTIL093');
  const fx: { block?: Awaited<ReturnType<typeof blockDelivery>>; media?: Awaited<ReturnType<typeof stubMedia>> } = {};
  let bill = '';

  try {
    await test.step('1. Log in and open QA Garment', async () => {
      await app.useCompany(os.COMPANY);   // QA GST Billing General: see the data note at the top
      bill = await os.saleBill(app, ledger, 1000, { create: true });   // the test ledger and its one voucher
      expect(bill, 'precondition: the voucher on the test ledger is saved').toBeTruthy();
      fx.block = await blockDelivery(app);
      fx.media = await stubMedia(app, 'QA-FAKE-MEDIA-ID');
    });

    await test.step('2. Open the Ledger report of the test ledger (it needs at least one voucher)', async () => {
      await openLedgerReport(app, ledger);
      await app.assertText(bill, { note: 'the report lists the voucher' });
    });

    await test.step("3-4. Click Share on the toolbar; hover What's App and click PDF", async () => {
      await sharePdf(app, WHATSAPP, "What's App");
    });

    await test.step('5. Read the dialog that opens', async () => {
      const said = await appToasts(app);
      await app.note(`Messages after What's App > PDF: ${said || '(none)'}; GetMediaLink answered by the test: ${fx.media!.hits()}`);
      await expect(page.locator(DIALOG).first(), `a "Share on Whatsapp" dialog opens (app said: ${said || 'nothing'})`).toBeVisible({ timeout: 15000 });
      expect(fx.media!.hits(), 'the file upload (GetMediaLink) was answered by the test stub').toBeGreaterThan(0);
      await expect(page.locator(DIALOG).getByText('WhatsApp Number').first(), 'label "WhatsApp Number"').toBeVisible();
      expect(await page.locator(`${DIALOG}//input[@id="mobileno"]`).first().inputValue(), 'the number box is empty').toBe('');
    });

    await test.step('6. Click Close (Esc)', async () => {
      await app.click(`${DIALOG}//*[@id="btnEsc"]`, { insideModal: true, note: 'Close (Esc)' });
      await app.sleep(2);
    });

    await test.step('7. Read the toast', async () => {
      const said = await appToasts(app);
      await app.note(`Messages after Close: ${said || '(none)'}`);
      expect(said, 'warning "Party Whatsapp Number not available."').toMatch(/Party Whatsapp Number not available\./i);
      expect(await page.locator(DIALOG).count(), 'the dialog is closed').toBe(0);
      expect(fx.block!.sent, 'no WhatsApp message is sent').toEqual([]);
    });
  } finally {
    if (fx.media) await fx.media.off();
    if (fx.block) await fx.block.off();
    await app.cleanup(async () => {
      if (!bill) return;
      await os.home(app);
      const said = await os.deleteBill(app, bill);
      await app.note(`Clean-up: delete bill ${bill}: ${said}`);
    });
  }
  await os.home(app);
});
