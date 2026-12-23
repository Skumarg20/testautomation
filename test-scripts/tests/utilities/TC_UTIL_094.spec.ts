// TC_UTIL_094: Same with GetMediaLink route-mocked to return empty Data   (P2; scenario NE-28)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: one credit sale bill of 1,000.00 today for a NEW customer QA_Cust_UTIL094_<time>
// (lib/outstandingSteps.saleBill, live FE_OS_004), so the Sale Register has a sale bill in the period without depending on
// other tests' bills. The bill is deleted at the end; the customer is kept.
// Common/GetMediaLink is answered by the test with empty Data (the sheet's override); the test checks the stub answered.
// Expected (code MrgHttpService.service.ts:709-719): toast "Attachment file not found!", no "Share on Whatsapp" dialog and
// no send call (delivery calls are refused and counted anyway).
// Sale Register: route /report/register/sale (sheet; ai-projects: Sale Register's share reaches the upload, "to verify live").
// Data notes: company QA GST Billing General (os.COMPANY; "any QA company with sale bills in the period").
// Destructive: creates a customer and a sale bill (bill deleted at the end), only in the QA company.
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

test('Same with GetMediaLink route-mocked to return empty Data',
  { tag: ['@TC_UTIL_094', '@p2', '@utilities', '@share'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_094', createsData: true });
  const page = app.page;
  const party = os.freshName('QA_Cust_UTIL094');
  const fx: { block?: Awaited<ReturnType<typeof blockDelivery>>; media?: Awaited<ReturnType<typeof stubMedia>> } = {};
  let bill = '';

  try {
    await test.step('1. Set the DevTools override of Common/GetMediaLink to return empty Data', async () => {
      await app.useCompany(os.COMPANY);
      bill = await os.saleBill(app, party, 1000, { create: true });   // a sale bill in the period
      expect(bill, 'precondition: a sale bill in the period').toBeTruthy();
      fx.block = await blockDelivery(app);
      fx.media = await stubMedia(app, '');
    });

    await test.step('2. Log in and open the QA company', async () => {
      await os.home(app);
    });

    await test.step('3. Open the Sale Register report (/report/register/sale)', async () => {
      await app.goto('/report/register/sale', { note: 'Sale Register' });
      await app.waitText('Sale Register');
      await app.sleep(4);
    });

    await test.step("4. Click Share > What's App > PDF", async () => {
      await sharePdf(app, WHATSAPP, "What's App");
    });

    await test.step('5. Read the toast', async () => {
      const said = await appToasts(app);
      await app.note(`Messages: ${said || '(none)'}; GetMediaLink answered by the test: ${fx.media!.hits()}`);
      expect(fx.media!.hits(), 'the file upload (GetMediaLink) was answered by the test stub (empty Data)').toBeGreaterThan(0);
      expect(said, 'toast "Attachment file not found!"').toMatch(/Attachment file not found!/i);
      expect(await page.locator('xpath=//ngb-modal-window[.//*[contains(normalize-space(),"Share on Whatsapp")]]').count(), 'no Share on Whatsapp dialog').toBe(0);
      expect(fx.block!.sent, 'no send call').toEqual([]);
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
