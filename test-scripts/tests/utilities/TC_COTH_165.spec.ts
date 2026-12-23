// TC_COTH_165: Offline while uploading items to the online store shows an error and uploads nothing   (P2)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Screens: Online Store /other/onlinestore ('Online Store Dashboard'), 'Manage Item' tile -> store 'Item List'
// (OnlineStoreProductList: radios All / 'Mapped Item (n)' / 'Un-Mapped Item', row check boxes, 'Upload Item') -
// backend/knowledge/extra/masters_b.yaml + ai-projects online-store.md:36,92,163. Messages 'Do you really want to upload
// <n> item(s)?', 'Item(s) uploaded successfully', 'Issue while uploading items' (OnlineStoreProductList.component.ts:186-271).
// Offline: app.network('offline') and the layer 'No internet connection found.' (as utilities/TC_UTIL_001).
// Test data the script makes itself: two NEW items QA_OS165_<time>_A / _B (lib/testData ensureItem; never uploaded, so
// they are not mapped).
// QUESTION: the sheet wants two items WITH stock; ensureItem makes them without opening stock. If the store list shows
// only items with stock, the script fails at step 3 (then buy stock for them first).
// QUESTION: the store must already exist in QA GST Billing General (Online Store opens its Dashboard, not 'Create
// Store'); the script never creates a store - it fails at step 1 when there is none.
// Company: QA GST Billing General (os.COMPANY, the sheet's QA Billing General).
// Destructive: creates two items in the QA company (kept: items cannot be deleted safely here and they are unique).
// Nothing must be uploaded; the network is put back online in a finally / clean-up block.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as data from '../../lib/testData';

const OVERLAY = 'No internet connection found.';
const SEARCH = 'xpath=(//input[@id="searchText" or @formcontrolname="searchText" or starts-with(@placeholder,"Search")][not(@type="hidden")])[1]';
const UPLOAD = 'xpath=(//button[normalize-space()="Upload Item"])[1]';
const tick = (name: string) => `xpath=(//*[normalize-space(text())="${name}"]/ancestor::*[.//input[@type="checkbox"]][1]//input[@type="checkbox"])[1]`;
const radio = (re: string) => `xpath=(//*[self::label or self::span or self::input][starts-with(normalize-space(.),"${re}")])[1]`;

/** n of 'Mapped Item (n)'. */
async function mappedCount(app: App): Promise<number> {
  const t = (await app.page.innerText('body').catch(() => '')) || '';
  const m = /(?<!Un-)Mapped Item\s*\((\d+)\)/i.exec(t);
  await app.note(`'Mapped Item (n)': ${m ? m[1] : '(not found)'}`);
  return m ? Number(m[1]) : -1;
}

async function itemList(app: App): Promise<void> {
  await os.home(app);
  await app.goto('/other/onlinestore', { note: "Left menu 'Online Store'" });
  await app.waitText('Manage Item');
  await app.clickText('Manage Item', { exact: false, note: "'Manage Item' tile" });
  await app.waitText('Item List');
  await app.sleep(3);
}

async function search(app: App, text: string): Promise<void> {
  await app.fill(SEARCH, text, { note: `Search ${text}` });
  await app.sleep(3);
}

test('Offline while uploading items to the online store shows an error and uploads nothing',
  { tag: ['@TC_COTH_165', '@p2', '@utilities', '@online_store'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_165', createsData: true });
  const page = app.page;
  const base = os.freshName('QA_OS165');
  const items = [`${base}_A`, `${base}_B`];
  let mapped = -1;
  let offline = false;
  let blocked = false;

  try {
    await test.step("1. Open the left menu 'Online Store' (route /other/onlinestore); the 'Online Store Dashboard' opens", async () => {
      await app.useCompany(os.COMPANY);
      for (const it of items) await data.ensureItem(app, it);
      await os.home(app);
      await app.goto('/other/onlinestore', { note: "Left menu 'Online Store'" });
      await app.sleep(4);
      await app.assertText('Online Store Dashboard', { note: "the 'Online Store Dashboard' opens (store already created)" });
    });

    await test.step("2. Click the 'Manage Item' tile: the store 'Item List' opens", async () => {
      await app.clickText('Manage Item', { exact: false, note: "'Manage Item' tile" });
      await app.waitText('Item List');
      await app.sleep(3);
    });

    await test.step("3. Note the 'Mapped Item (n)' count and find the two test items in the not-mapped list", async () => {
      mapped = await mappedCount(app);
      expect(mapped, "'Mapped Item (n)' is shown").toBeGreaterThanOrEqual(0);
      await app.click(radio('Un-Mapped'), { note: 'Un-Mapped Item list' });
      await app.sleep(2);
      await search(app, base);
      for (const it of items) await app.assertVisible(`xpath=//*[normalize-space(text())="${it}"]`, { note: `${it} is in the not-mapped list` });
    });

    await test.step("4. Tick the checkbox of the two test items (the 'Upload Item' button becomes enabled)", async () => {
      await app.assertDisabled(UPLOAD, { note: "'Upload Item' disabled with nothing ticked" });
      for (const it of items) await app.click(tick(it), { note: `Tick ${it}` });
      await app.sleep(1);
      await app.assertEnabled(UPLOAD, { note: "'Upload Item' is enabled" });
    });

    await test.step('5. Turn the network off', async () => {
      offline = true;
      await app.network('offline', { note: 'Network offline' });
      await app.sleep(3);
    });

    await test.step("6. Click 'Upload Item' (if the offline layer covers the page, note that and skip to step 8)", async () => {
      const clicked = await page.locator(UPLOAD.slice(6)).first().click({ timeout: 4000 }).then(() => true, () => false);
      blocked = !clicked;
      await app.note(clicked ? "'Upload Item' clicked offline" : "the offline layer covers the page: 'Upload Item' cannot be clicked");
      if (blocked) {
        await expect(page.getByText(OVERLAY, { exact: true }), "offline: the 'No internet connection found.' layer").toBeVisible();
      }
      await app.sleep(2);
    });

    await test.step("7. At 'Do you really want to upload 2 item(s)?' click Yes and read the message", async () => {
      if (blocked || app.failed) return;
      const toasts = os.watchToasts(app);
      const asked = await page.getByText(/Do you really want to upload 2 item\(s\)\?/i).first().isVisible().catch(() => false);
      const layer = await page.getByText(OVERLAY, { exact: true }).isVisible().catch(() => false);
      if (asked) {
        await page.locator('xpath=(//ngb-modal-window//button[normalize-space()="Yes" or @id="btnYes"])[last()]').click({ timeout: 4000 }).catch(() => undefined);
        await app.sleep(5);
      }
      const said = `${await toasts()} ${((await page.locator('ngb-modal-window:visible').last().innerText().catch(() => '')) || '')}`.replace(/\s+/g, ' ');
      const layerNow = layer || (await page.getByText(OVERLAY, { exact: true }).isVisible().catch(() => false));
      await app.note(`offline upload: asked ${asked}, layer ${layerNow}, message "${said.trim()}"`);
      await app.screenshot('TC_COTH_165_offline');
      expect(said, "never 'Item(s) uploaded successfully'").not.toMatch(/uploaded successfully/i);
      expect(layerNow || /Issue while uploading items/i.test(said), "offline: the 'No internet connection found.' layer, or 'Issue while uploading items'").toBe(true);
    });

    await test.step('8. Turn the network on, wait for the page to be usable, reload the Item List', async () => {
      await page.context().setOffline(false);
      await app.network('online', { note: 'Network online' });
      offline = false;
      await expect(page.getByText(OVERLAY, { exact: true }), 'the offline layer is gone').toBeHidden({ timeout: 20000 });
      await app.click('xpath=(//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok" or normalize-space()="No" or @id="btnNo"])[last()]', { optional: true, insideModal: true, note: 'Close a leftover message' });
      await itemList(app);
    });

    await test.step("9. Look at the two test items and the 'Mapped Item (n)' count", async () => {
      expect(await mappedCount(app), "'Mapped Item (n)' is unchanged").toBe(mapped);
      await app.click(radio('Un-Mapped'), { note: 'Un-Mapped Item list' });
      await app.sleep(2);
      await search(app, base);
      for (const it of items) await app.assertVisible(`xpath=//*[normalize-space(text())="${it}"]`, { note: `${it} is still not mapped (Un-Mapped)` });
      await app.click(radio('Mapped Item'), { note: 'Mapped Item list' });
      await app.sleep(2);
      await search(app, base);
      for (const it of items) await app.assertNotVisible(`xpath=//*[normalize-space(text())="${it}"]`, { note: `no half upload: ${it} is not in the store` });
    });
  } finally {
    if (offline) await page.context().setOffline(false).catch(() => undefined);
    await app.cleanup(async () => {
      if (offline) await app.network('online', { note: 'Network back online' });
      await os.home(app);
    });
  }
});
