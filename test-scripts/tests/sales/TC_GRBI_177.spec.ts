// TC_GRBI_177: POS? = No (default for Supermarket and Billing) does not offer the POS billing screen   (P2)
// Source: test-cases/trades/trade_grocery_billing.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet: the old AI script (never run) set POS? with ensureSetting (twice) and clicked
// the first 'Sale' text on the page; it also never did step 3 (click the entry if it is there).
// Test data: none. Company QA Grocery, whose baseline has POS? = No (backend/config/qa_baseline/qa_grocery.json,
// select#ddl4093): the precondition is only checked, never set (POS? is one-way).
// Side menu: Sale group as lib/outstandingSteps.saleReturnList opens it (live 11-Dec-2026); screens.json names the
// entry 'POS' (menu sale, path POS).
// QUESTION (sheet, UNVERIFIED): whether POS? = No hides the menu entry or only blocks the screen; the sheet accepts
// either, so: no entry passes; an entry that is there must not open the POS billing screen (Mobile / Name fields).
// Destructive: no.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const GROCERY = 'QA Grocery';
const ROW0 = '//div[@row-index="0"]';

/** Real WhatsApp / SMS / e-mail is never sent from a test: such requests are aborted while the test runs. */
const SEND = /whatsapp|sendsms|send-sms|smssend|sendmail|send-mail|sendemail|emailsend/i;
const blockSend = (r: import('@playwright/test').Route) => r.abort();
async function blockMessages(app: App): Promise<void> {
  await app.page.route(SEND, blockSend);
}
async function unblockMessages(app: App): Promise<void> {
  await app.page.unroute(SEND, blockSend).catch(() => undefined);
}

/** Type `text` key by key into the grid editor `sel` (the editors take keys, as TC_SALE_314 did live). */
async function typeIn(app: App, sel: string, text: string | number): Promise<void> {
  await app.press('Control+a', { target: sel });
  for (const ch of String(text)) await app.press(ch, { target: sel });
  await app.sleep(0.5);
}

/** Cells of the grid row `idx` outside any window: by col-id AND by header text (an open editor gives its value). */
async function gridRow(app: App, idx = 0): Promise<Record<string, string>> {
  if (app.failed) return {};
  return app.page.evaluate((i) => {
    const heads: Record<string, string> = {};
    document.querySelectorAll('.ag-header-cell[col-id]').forEach((h) => {
      if (!h.closest('ngb-modal-window')) heads[h.getAttribute('col-id') || ''] = ((h as HTMLElement).innerText || '').trim();
    });
    const out: Record<string, string> = {};
    document.querySelectorAll(`[role=row][row-index="${i}"] [col-id]`).forEach((c) => {
      if (c.closest('ngb-modal-window') || c.closest('.ag-header')) return;
      const id = c.getAttribute('col-id') || '';
      const inp = c.querySelector('input') as HTMLInputElement | null;
      const v = ((inp && inp.value) || (c as HTMLElement).innerText || '').trim();
      if (!v || out[id]) return;
      out[id] = v;
      if (heads[id]) out[heads[id]] = v;
    });
    return out;
  }, idx);
}

const POS_ENTRY = 'xpath=//a[starts-with(@id,"menu-")][normalize-space()="POS" or @title="POS" or normalize-space()="Point of Sale" or @title="Point of Sale"]';

test('POS? = No (default for Supermarket and Billing) does not offer the POS billing screen',
  { tag: ['@TC_GRBI_177', '@p2', '@sales', '@pos', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_177', createsData: false });
  let entries = 0;

  await test.step("Precondition: Control Room 'POS?' (CR 4093) = No (default)", async () => {
    await app.useCompany(GROCERY);
    await app.assertSetting('POS? = No');
  });

  await test.step('1. Open the Sale menu', async () => {
    await os.home(app);
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Purchase")]', { note: 'Side menu: fold (Purchase)' });
    await app.sleep(1);
    await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@id,"menu") and contains(.,"Sale")]', { note: 'Side menu: Sale' });
    await app.sleep(1.5);
    await app.assertVisible('xpath=//a[@title="Return" and starts-with(@id,"menu-")]', { note: 'the Sale menu is open (its Return entry shows)' });
  });

  await test.step('2. Look for the POS / Point of Sale entry', async () => {
    await app.screenshot('TC_GRBI_177_sale_menu');
    if (app.failed) return;
    const all = app.page.locator(POS_ENTRY);
    for (let i = 0; i < (await all.count()); i++) if (await all.nth(i).isVisible().catch(() => false)) entries += 1;
    await app.note(`POS / Point of Sale entries shown in the Sale menu: ${entries}`);
  });

  await test.step('3. If present, click it and note what opens', async () => {
    if (app.failed || entries === 0) return;   // not offered: the expected result
    await app.click(`${POS_ENTRY} >> visible=true`, { note: 'the POS entry that is shown' });
    await app.sleep(4);
    await app.screenshot('TC_GRBI_177_after_click');
    const text = (await app.page.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ');
    await app.note(`After the click: ${app.page.url()} ${text.slice(0, 300)}`);
    expect(/\/pos/i.test(new URL(app.page.url()).pathname) && /Mobile/i.test(text),
      'The Point of Sale entry does not open the POS billing screen while POS? = No').toBe(false);
  });

  await os.home(app);
});
