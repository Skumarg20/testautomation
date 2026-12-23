// TC_UTIL_095: Share via Email for a party without an email address   (P2; scenario NE-29)
// Source: test-cases/library/utilities.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself: one credit sale bill of 1,000.00 today for a NEW customer QA_Cust_UTIL095_<time>
// (lib/outstandingSteps.saleBill, live FE_OS_004), so the Sale Register has a sale bill in the period. Deleted at the end.
// Screens (ai-projects e2e_specs/notifications-export.md, "to verify live"): Share > Email > PDF opens "New Email"; the To
// row is found by its label "To" and each address chip has a remove "X"; Send button. On a report draft To is prefilled
// with the user's own address (share.component EmailFormat), so the sheet removes every chip.
// TODO live: the chip markup - a remove control is any x / X / × / close / remove element inside the To row.
// SAFETY: Template/SendEmailPdfExcel (and every other delivery call) is refused (aborted) and counted, so even a Send with
// an address left in To delivers nothing; the count must stay 0 (sheet: "no Template/SendEmailPdfExcel call").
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

const MAIL = 'xpath=//ngb-modal-window[.//*[contains(normalize-space(),"New Email")]]';
const TO_ROW = `${MAIL}//*[normalize-space(text())="To"]/ancestor::*[.//input][1]`;
const CHIP_X = `${TO_ROW}//*[normalize-space()="x" or normalize-space()="X" or normalize-space()="×" or contains(@class,"remove") or contains(@class,"close")][not(self::input)]`;

test('Share via Email for a party without an email address',
  { tag: ['@TC_UTIL_095', '@p2', '@utilities', '@share'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_095', createsData: true });
  const page = app.page;
  const party = os.freshName('QA_Cust_UTIL095');
  const fx: { block?: Awaited<ReturnType<typeof blockDelivery>> } = {};
  let bill = '';

  try {
    await test.step('1. Log in and open the QA company', async () => {
      await app.useCompany(os.COMPANY);
      bill = await os.saleBill(app, party, 1000, { create: true });   // a sale bill in the period
      expect(bill, 'precondition: a sale bill in the period').toBeTruthy();
      fx.block = await blockDelivery(app);
    });

    await test.step('2. Open the Sale Register report (/report/register/sale)', async () => {
      await app.goto('/report/register/sale', { note: 'Sale Register' });
      await app.waitText('Sale Register');
      await app.sleep(4);
    });

    await test.step('3. Click Share > Email > PDF', async () => {
      await sharePdf(app, EMAIL, 'Email');
      await expect(page.locator(MAIL).first(), 'the "New Email" window opens').toBeVisible({ timeout: 20000 });
    });

    await test.step('4. In the "New Email" window remove every address chip in To (click the X on each)', async () => {
      await expect(page.locator(TO_ROW).first(), 'the To row of the New Email window').toBeVisible();
      for (let i = 0; i < 10 && (await page.locator(CHIP_X).count()); i++) {
        await page.locator(CHIP_X).first().click();
        await app.sleep(0.5);
      }
      expect(await page.locator(CHIP_X).count(), 'no address chip is left in To').toBe(0);
      const left = ((await page.locator(TO_ROW).first().innerText().catch(() => '')) || '');
      expect(left, 'no e-mail address is left in To').not.toMatch(/@/);
    });

    await test.step('5. Click Send', async () => {
      await app.click(`${MAIL}//button[normalize-space()="Send"]`, { insideModal: true, note: 'Send (To is empty; delivery is blocked anyway)' });
      await app.sleep(3);
    });

    await test.step('6. Read the toast', async () => {
      const said = await appToasts(app);
      await app.note(`Messages: ${said || '(none)'}`);
      expect(said, 'toast "Please enter a valid Email Id!"').toMatch(/Please enter a valid Email Id!/i);
      expect(fx.block!.sent, 'no Template/SendEmailPdfExcel call and no mail goes out').toEqual([]);
      await expect(page.locator(MAIL).first(), 'the New Email window stays open').toBeVisible();
    });
  } finally {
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
