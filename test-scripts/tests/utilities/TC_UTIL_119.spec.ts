// TC_UTIL_119: Set as Default is tenant-wide state: only exercised if the original default is restored and verified   (P2; scenario TD-10)
// Source: test-cases/library/utilities.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screens: lib/invoiceTemplateSteps.ts (defaultCard = the card with .checkmark, setAsDefault = 'Set as Default' + Confirmation
//   #btnYes, putBackDefault) and template-designer.md (the default card shows ✔ and no Set as Default).
// Company: QA Billing General (sheet). Test data: none created on purpose. Set as Default on a predefined card may leave a
//   custom copy with the card's name (lib note on putBackDefault): copies of the chosen card that are not the default are deleted.
// Safety: the original default must be readable (a ✔ card) BEFORE anything is changed - otherwise the test fails at step 5 and
//   changes nothing (sheet precondition: it must be restored). If a later step fails, `finally` puts the original default back.
// QUESTION: refs say a predefined default may show no ✔ (UNVERIFIED); then this case cannot run safely and fails at step 5.
// Changes tenant-wide state and restores it. Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

const COMPANY = 'QA Billing General';

async function saleBill(app: App): Promise<void> {
  await app.click('xpath=(//*[normalize-space(text())="Sale Bill"])[1]', { note: 'Sale Bill' });
  await app.waitText('Template Customize - Sale Bill');
  await app.sleep(4);
  await tpl.showMore(app);       // the default may be a predefined card further down
}
async function markedCount(app: App): Promise<number> {
  return (await app.page.locator(id.PREDEF_AREA).locator('.card.print-thumb .checkmark').count())
    + (await app.page.locator(id.CUSTOM_AREA).locator('.card.print-thumb .checkmark').count());
}
/** 'Set as Default' on the card named `name` (custom first, else predefined) and Yes; returns the messages seen. */
async function setDefault(app: App, name: string): Promise<string> {
  const said = tpl.watchMessages(app);
  const area = (await tpl.card(app.page, 'custom', name).count()) ? 'custom' : 'predef';
  await tpl.setAsDefault(app, area, name);
  for (let i = 0; i < 20 && !/Default Successfully/i.test(await said()); i++) await app.page.waitForTimeout(500);
  return said();
}

test('Set as Default is tenant-wide state: only exercised if the original default is restored and verified',
  { tag: ['@TC_UTIL_119', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_119', createsData: true });
  const page = app.page;
  let was: { area: tpl.Area; name: string } | null = null;
  let chosen = '';
  let restored = false;
  try {
    await test.step('1. Log in and open company QA Billing General', async () => {
      await id.enterCompany(app, COMPANY);
    });
    await test.step('2. Click the "Utilities & Tools" icon in the left menu', async () => {
      await app.goto('/mb/utillity-menu');
      await app.waitText('Invoice Template');
      await app.sleep(2);
    });
    await test.step('3. Click "Invoice Template" (Template Management group); the "Template Customize" screen opens (URL /print-template)', async () => {
      await app.click('xpath=(//*[normalize-space(text())="Invoice Template"])[1]', { note: 'Invoice Template' });
      await app.waitText('Template Customize');
      expect(page.url(), 'URL /print-template').toContain('/print-template');
    });
    await test.step('4. In the voucher-type list on the left click "Sale Bill"', async () => {
      await saleBill(app);
    });
    await test.step('5. Note the card that shows the ✔ default mark', async () => {
      was = await tpl.defaultCard(page);
      await app.note(`Original Sale Bill default: ${was ? `${was.name} (${was.area})` : '(none marked)'}`);
      expect(was, 'the original default card is marked ✔ (needed to restore it)').not.toBeNull();
    });
    await test.step('6. Click "Show More" and on another predefined card (e.g. "Parameter-Page") click "Set as Default"', async () => {
      chosen = was!.name.toLowerCase() === 'parameter-page' ? 'Full-Page' : 'Parameter-Page';
      await tpl.showMore(app);
      const c = tpl.card(page, 'predef', chosen).first();
      await c.hover();
      await app.sleep(0.8);
      await c.getByRole('button', { name: /Set as\s+Default/i }).click();
      await app.sleep(1);
    });
    await test.step('7. In the "Confirmation" window click "Yes"', async () => {
      const said = tpl.watchMessages(app);
      await page.locator('ngb-modal-window #btnYes').last().click();
      for (let i = 0; i < 20 && !/Default Successfully/i.test(await said()); i++) await page.waitForTimeout(500);
      expect(await said(), 'message "Template Saved as Default Successfully"').toMatch(/Template Saved as Default Successfully/i);
    });
    await test.step('8. Click "Sale Bill" again and check which card has ✔', async () => {
      await saleBill(app);
      await app.screenshot('TC_UTIL_119_changed');
      const now = await tpl.defaultCard(page);
      expect(now?.name.toLowerCase(), `${chosen} shows ✔`).toBe(chosen.toLowerCase());
      expect(await tpl.card(page, now!.area, now!.name).first().getByRole('button', { name: /Set as\s+Default/i }).count(),
        `${chosen} loses its "Set as Default" button`).toBe(0);
      expect(await markedCount(app), 'only one card is the default').toBe(1);
    });
    await test.step('9. Restore: on the originally noted card click "Set as Default" and answer Yes', async () => {
      const said = await setDefault(app, was!.name);
      await app.note(`Restore messages: ${said}`);
    });
    await test.step('10. Click "Sale Bill" again and check the ✔ is back on the original card', async () => {
      await saleBill(app);
      const now = await tpl.defaultCard(page);
      expect(now?.name.toLowerCase(), `the original card ${was!.name} is the default again`).toBe(was!.name.toLowerCase());
      expect(await markedCount(app), 'only one card is the default').toBe(1);
      restored = true;
      // a custom copy of the chosen card left by Set as Default (not the default) is removed
      await id.deleteCustomCards(app, chosen);
    });
  } finally {
    if (was && chosen && !restored) await tpl.putBackDefault(page, 'Sale Bill', was, [chosen]);
  }
  await id.toDashboard(page);
});
