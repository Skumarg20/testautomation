// TC_COTH_164: Drug Helpline while offline shows the no-internet message   (P3)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Offline = app.network('offline') (browser context offline; the app's 'offline' listener shows the layer - as
// utilities/TC_UTIL_001 and sales/TC_COTH_167). Layer texts 'No internet connection found.' / 'Check your connection or
// try again.' (app.component.ts:29-35, data-sync-offline DS-01); guard text 'Internet Required for this option!'
// (homelayout.component.ts:2785-2787, DS-09). Header link 'Drug Helpline' and title 'PharmaNxt - Free Drug Helpline
// (Beta Version !)' as TC_COTH_161 (passed 18-Nov-2026 in QA GST Pharma Distribution, which is why that company is used:
// the sheet's 'QA Chemist or QA Pharma Distribution').
// "Without a reload": the page's main frame does not navigate / reload between going online and the layer going away.
// QUESTION: whether a user can click the header link through the layer is UNVERIFIED; the click is tried as a user
// does (a blocked click is noted, the layer itself is then the no-internet message, as the sheet says).
// Test data: none. Not destructive (the network is put back online in a finally / clean-up block).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

const OVERLAY_TITLE = 'No internet connection found.';
const OVERLAY_HINT = 'Check your connection or try again.';
const GUARD = 'Internet Required for this option!';

test('Drug Helpline while offline shows the no-internet message',
  { tag: ['@TC_COTH_164', '@p3', '@utilities', '@offline'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_164', createsData: false });
  const page = app.page;
  let offline = false;
  let reloads = 0;
  const onNav = (f: import('@playwright/test').Frame) => { if (f === page.mainFrame()) reloads += 1; };

  try {
    await test.step('1. Log in and open the pharma company; stay on the dashboard (Alt+H)', async () => {
      await app.useCompany('QA GST Pharma Distribution');
      await os.home(app);
      // precondition: online, the header Drug Helpline is there (its page opening is checked again in step 7)
      await expect(page.getByText('Drug Helpline', { exact: true }).first(), "header link 'Drug Helpline' is shown").toBeVisible();
    });

    await test.step('2. Turn the network off (Wi-Fi off or DevTools > Network > Offline)', async () => {
      offline = true;
      await app.network('offline', { note: 'Network offline' });
    });

    await test.step("3. Wait up to 10 seconds and look at the screen: the full-screen 'No internet connection found.' layer should cover the page", async () => {
      await expect(page.getByText(OVERLAY_TITLE, { exact: true }), "'No internet connection found.' layer within 10 s").toBeVisible({ timeout: 10000 });
      await app.screenshot('TC_COTH_164_offline');
    });

    await test.step("4. Click 'Drug Helpline' in the header (if the layer blocks the click, note that; the layer itself is the no-internet message)", async () => {
      const clicked = await page.getByText('Drug Helpline', { exact: true }).first().click({ timeout: 4000 }).then(() => true, () => false);
      await app.note(clicked ? 'Drug Helpline was clicked through' : 'the layer blocks the click on Drug Helpline');
      await app.sleep(2);
    });

    await test.step('5. Look at the message shown and at the URL', async () => {
      const layer = await page.getByText(OVERLAY_TITLE, { exact: true }).isVisible().catch(() => false);
      const hint = await page.getByText(OVERLAY_HINT, { exact: true }).isVisible().catch(() => false);
      const guard = await page.getByText(GUARD).first().isVisible().catch(() => false);
      await app.note(`offline: layer ${layer}, hint ${hint}, guard ${guard}, url ${page.url()}`);
      await app.screenshot('TC_COTH_164_after_click');
      expect((layer && hint) || guard, "'No internet connection found.' + 'Check your connection or try again.' layer, or 'Internet Required for this option!'").toBe(true);
      expect(page.url(), 'the app does not navigate to /pharmanxt while offline').not.toMatch(/\/pharmanxt/i);
      const body = ((await page.innerText('body').catch(() => '')) || '').trim();
      expect(body.length, 'never a blank / white page').toBeGreaterThan(20);
    });

    await test.step('6. Turn the network on again and wait for the layer to go', async () => {
      page.on('framenavigated', onNav);
      await app.network('online', { note: 'Network online' });
      offline = false;
      await expect(page.getByText(OVERLAY_TITLE, { exact: true }), 'after reconnecting the layer disappears').toBeHidden({ timeout: 20000 });
      expect(reloads, 'the layer went away without a reload').toBe(0);
      page.off('framenavigated', onNav);
      await app.click('xpath=(//ngb-modal-window//button[normalize-space()="OK" or normalize-space()="Ok" or @id="btnYes"])[1]', { optional: true, insideModal: true, note: 'Close the warning (when shown)' });
    });

    await test.step("7. Click 'Drug Helpline' again", async () => {
      await app.clickText('Drug Helpline', { note: 'Header: Drug Helpline' });
      await app.waitText('PharmaNxt - Free Drug Helpline (Beta Version !)', { note: 'Drug Helpline opens the PharmaNxt page normally' });
      expect(page.url(), 'the PharmaNxt route').toMatch(/\/pharmanxt/i);
      await app.screenshot('TC_COTH_164_online');
    });
  } finally {
    page.off('framenavigated', onNav);
    if (offline) await page.context().setOffline(false).catch(() => undefined);
    await app.cleanup(async () => {
      if (offline) await app.network('online', { note: 'Network back online' });
      await os.home(app);
    });
  }
});
