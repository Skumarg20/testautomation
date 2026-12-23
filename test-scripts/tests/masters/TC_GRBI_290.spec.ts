// TC_GRBI_290: Sales Promotions menu visibility when Control Room Sales Promotions = No   (P2; QA Grocery)
// Source: test-cases/trades/trade_grocery_billing.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Settings: Sales Promotions (CR 4161) = No first (the QA Grocery baseline, made sure with ensureSetting), Yes in step 3
// (set_setting: Control Room saved, the app reloaded by the library); the fixture puts the original value back.
// Screens / selectors: the left menu's search box and the entry 'Master / Sales Promotions' (masters/TC_GRBI_295, passed);
// heading 'Scheme Management', route /mstr/scheme/list.
// Step 2 (direct URL with No) has no expected result in the sheet ('UNVERIFIED: behaviour of the direct URL'): the page
// reached is recorded in the step log only.
// Test data: none (read-only apart from the setting).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const CO = 'QA Grocery';
const ENTRY = 'xpath=//p[normalize-space()="Master / Sales Promotions"]';

/** Left menu: search 'Sales Prom'; returns whether the Master > Sales Promotions entry is offered. */
async function lookForEntry(app: App): Promise<boolean> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Left menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', 'Sales Prom', { insideModal: true, note: 'Menu search: Sales Prom' });
  await app.sleep(2.5);
  const n = app.failed ? -1 : await app.page.locator(ENTRY).count();
  let shown = false;
  for (let i = 0; i < Math.max(n, 0); i++) if (await app.page.locator(ENTRY).nth(i).isVisible().catch(() => false)) shown = true;
  await app.note(`Master > Sales Promotions in the menu: ${shown ? 'shown' : 'hidden'}`);
  return shown;
}

test('Sales Promotions menu visibility when Control Room Sales Promotions = No',
  { tag: ['@TC_GRBI_290', '@p2', '@masters', '@schemes'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_290', createsData: false });

  await test.step('1. Open the left menu Master and look for Sales Promotions', async () => {
    await app.useCompany(CO);
    await app.ensureSetting('Sales Promotions = No', { note: 'precondition: Sales Promotions = No' });
    await app.assertSetting('Sales Promotions = No');
    const shown = await lookForEntry(app);
    await app.screenshot('TC_GRBI_290_no');
    if (!app.failed) expect(shown, 'With No the Master > Sales Promotions entry is hidden').toBe(false);
    await app.page.mouse.move(900, 300);
  });

  await test.step('2. In the address bar open <app url>/mstr/scheme/list and note what happens', async () => {
    await app.goto('/mstr/scheme/list');
    await app.sleep(4);
    const heading = app.failed ? '' : await app.page.locator('h1, h2, h3, h4, .page-title, .title').first().innerText().catch(() => '');
    await app.note(`Direct URL with Sales Promotions = No: landed on ${new URL(app.page.url()).pathname} ('${heading.trim()}')`);
    await app.screenshot('TC_GRBI_290_url');
    await os.home(app);
  });

  await test.step('3. Set Control Room > Sales Promotions = Yes, Esc > Save > Ok', async () => {
    await app.setSetting('Sales Promotions = Yes');
    await app.assertSetting('Sales Promotions = Yes');
  });

  await test.step('4. Open Master again and look for Sales Promotions', async () => {
    const shown = await lookForEntry(app);
    await app.screenshot('TC_GRBI_290_yes');
    if (!app.failed) expect(shown, 'With Yes the entry is shown').toBe(true);
    await app.click(ENTRY, { insideModal: true, note: 'Sales Promotions' });
    await app.waitText('Scheme Management', { note: '... and opens the scheme list' });
    await app.sleep(2);
    expect(new URL(app.page.url()).pathname, 'the scheme list route').toMatch(/\/scheme\/list/i);
    await os.home(app);
  });
});
