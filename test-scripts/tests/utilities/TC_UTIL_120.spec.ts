// TC_UTIL_120: Name at max length / special characters. UNVERIFIED limits.   (P2; scenario TD-11)
// Source: test-cases/library/utilities.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Screens: lib/invoiceTemplateSteps.ts / lib/invoiceDesign.ts (Template Studio name box input[formcontrolname="name"], Save,
//   toasts .notifier__notification read by watchMessages).
// Company: QA Billing General (sheet). Test data the script makes itself: QA-<ddHHmmss>- + 100 x 'A', and
//   QA-<ddHHmmss>-Sp&#'"/<>; every custom card whose name starts with QA-<ddHHmmss>- is deleted at the end.
// The sheet allows either outcome for each name (box stops at its maximum / a clear message; saved and shown exactly / refused
//   with a message); each step asserts that one of them happened, and a saved name must show exactly what the box held.
// QUESTION: FE_IT_019 reads in code that only an empty name is checked on the client; the length limit is in no source.
// Destructive (creates and deletes custom templates). Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

const COMPANY = 'QA Billing General';
const M = 'ngb-modal-window';

async function saleBill(app: App): Promise<void> {
  await app.click('xpath=(//*[normalize-space(text())="Sale Bill"])[1]', { note: 'Sale Bill' });
  await app.waitText('Template Customize - Sale Bill');
  await app.sleep(4);
}
async function tickSaveAsTemplate(app: App): Promise<void> {
  const tick = app.page.locator(`${M} #savetemplate`);
  if (!(await tick.isChecked().catch(() => false))) {
    await app.page.locator(M).getByText('Save as Template', { exact: true }).click().catch(async () => { await tick.check({ force: true }); });
    await app.sleep(1);
  }
  expect(await tick.isChecked(), '"Save as Template" is ticked').toBe(true);
}
/** Save; returns the messages and whether the editor is still open; the screen must not be blank. */
async function save(app: App): Promise<{ msgs: string; open: boolean }> {
  const said = tpl.watchMessages(app);
  await app.page.locator(`${M} .save-temp button`, { hasText: 'Save' }).click({ timeout: 90000, noWaitAfter: true });
  await app.sleep(6);
  const msgs = await said();
  const open = await app.page.locator(tpl.TITLE).isVisible().catch(() => false);
  const body = (await app.page.locator('body').innerText().catch(() => '')).trim();
  expect(body.length, 'no blank screen after Save').toBeGreaterThan(0);
  expect(msgs, 'no unhandled error').not.toMatch(/error occurred|exception|something went wrong/i);
  if (open) await id.closeEditor(app);
  return { msgs, open };
}

test('Name at max length / special characters. UNVERIFIED limits.',
  { tag: ['@TC_UTIL_120', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'TC_UTIL_120', createsData: true });
  const page = app.page;
  const run = tpl.runName('R').slice(2);
  const prefix = `QA-${run}-`;
  const longName = `${prefix}${'A'.repeat(100)}`;
  const special = `${prefix}Sp&#'"/<>`;
  let kept = '';
  let longSave = { msgs: '', open: false };
  let spSave = { msgs: '', open: false };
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
    await test.step('5. Click "Show More" under "Predefined Template" so all built-in cards are listed', async () => {
      expect(await tpl.showMore(app), '"Show More" is offered').toBe(true);
    });
    await test.step('6. On the "Full-Page" card click "Customise"; the "Template Studio" dialog opens', async () => {
      await tpl.customise(app, 'predef', 'Full-Page');
    });
    await test.step('7. Tick "Save as Template"', async () => {
      await tickSaveAsTemplate(app);
    });
    await test.step('8. Type a long name of 100+ characters, e.g. QA-<run_id>- followed by repeated A', async () => {
      const box = page.locator(tpl.NAME_BOX);
      await box.click();
      await box.pressSequentially(longName, { delay: 10 });
      await box.press('Tab');
    });
    await test.step('9. Look at how many characters the box accepts, then click "Save"', async () => {
      kept = await page.locator(tpl.NAME_BOX).inputValue();
      const max = await page.locator(tpl.NAME_BOX).getAttribute('maxlength');
      await app.note(`typed ${longName.length} characters; the box holds ${kept.length} (maxlength ${max ?? 'none'})`);
      longSave = await save(app);
      await app.note(`long name save: messages "${longSave.msgs}", editor open ${longSave.open}`);
      // saved: step 11 checks the card shows exactly what the box held; not saved: a clear message is required
      if (!/Template Saved Successfully/i.test(longSave.msgs)) {
        expect(longSave.msgs.trim(), 'Save of the long name shows a clear message').not.toBe('');
      }
    });
    await test.step('10. Customise Full-Page again, tick "Save as Template", type QA-<run_id>-Sp&#\'"/<> and click "Save"', async () => {
      await saleBill(app);
      await tpl.showMore(app);
      await tpl.customise(app, 'predef', 'Full-Page');
      await tickSaveAsTemplate(app);
      await page.locator(tpl.NAME_BOX).fill(special);
      await page.locator(tpl.NAME_BOX).press('Tab');
      spSave = await save(app);
      await app.note(`special-character name save: messages "${spSave.msgs}", editor open ${spSave.open}`);
    });
    await test.step('11. Click "Sale Bill" again and read the names on the new custom cards', async () => {
      await saleBill(app);
      await app.screenshot('TC_UTIL_120_cards');
      const mine = (await tpl.names(page, 'custom')).filter((n) => n.startsWith(prefix));
      await app.note(`new custom cards: ${JSON.stringify(mine)}`);
      for (const n of mine) expect(n, 'no encoding garbage like &amp;').not.toMatch(/&amp;|&lt;|&gt;|&quot;|&#\d+;/);
      if (/Template Saved Successfully/i.test(longSave.msgs)) {
        expect(mine, 'the long name is shown exactly as the box held it (no silent truncation)').toContain(kept);
      }
      if (/Template Saved Successfully/i.test(spSave.msgs)) {
        expect(mine, 'the special-character name is saved and displayed correctly').toContain(special);
      } else {
        expect(spSave.msgs.trim(), 'the special-character name is refused with a message').not.toBe('');
        expect(mine, 'a refused name is not listed').not.toContain(special);
      }
    });
    await test.step('12. Clean up: hover the QA-... custom card, click Delete, answer Yes. (both cards)', async () => {
      for (let k = 0; k < 3; k++) {
        const c = tpl.card(page, 'custom', new RegExp(`^\\s*QA-${run}-`)).first();
        if (!(await c.count())) break;
        await c.hover();
        await app.sleep(0.8);
        await c.locator('button[title="Delete"]').click({ force: true });
        await app.waitText('Are you sure you want to delete the selected Record?');
        await page.locator(`${M} #btnYes`).last().click();
        await app.sleep(4);
        await saleBill(app);
      }
      expect(await tpl.card(page, 'custom', new RegExp(`^\\s*QA-${run}-`)).count(), 'both cards are deleted').toBe(0);
    });
  } finally {
    await tpl.dropCustom(page, 'Sale Bill', new RegExp(`^\\s*QA-${run}-`));
  }
  await id.toDashboard(page);
});
