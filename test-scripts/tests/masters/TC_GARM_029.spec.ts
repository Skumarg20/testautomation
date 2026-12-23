// TC_GARM_029: Create Item in a Garment company has no Salt field   (P3; QA Garment)
// Source: test-cases/trades/trade_garment.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 over the old AI script (never run): it looked at the first section only.
// Data note: the sheet asks for a freshly created Garment company whose Control Room was never edited. Tests may not create
// companies, so QA Garment is used: its QA baseline of 'Salt Master' is No, the same as the code default for business
// type 8 (backend/knowledge/control_room.yaml: Salt Master default F for 2, 8, 12, 19; qa garment No). The case does not
// change the setting; step 1 reads it so a changed company is seen at once.
// Screens / selectors: Item List (Alt+I) > F2 'Create Item'; sections are the form's tabs / headings (Advance Info ...);
// the salt box id of the chemist item form is #salt (old script, TC_CHEM specs).
// Test data: none (read-only; Create Item is closed without saving).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
// Reviewer (MargBooks_E2E_TestCases ... (1).xlsx, sheet Item, Remark): 'System should navigate to Dashboard' - step 3 presses Esc
// on Create Item and checks the app is on the Dashboard afterwards (and that nothing was saved).
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import { getToasts } from '../../lib/safety';

const CO = 'QA Garment';
const SALT = /\b(salt|composition)\b/i;

test('Create Item in a Garment company has no Salt field',
  { tag: ['@TC_GARM_029', '@p3', '@masters', '@item-master'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_029', createsData: false });
  let mark = 0;

  await test.step("1. Open Master > Inventory Master > Item and press F2 / '+'", async () => {
    await app.useCompany(CO);
    await app.assertSetting('Salt Master = No', { note: 'company as a fresh Garment company (Salt Master = No for business type 8)' });
    await os.home(app);
    await app.press('Alt+i', { note: 'Item List (Alt+I)' });
    await app.waitText('Item List');
    await app.sleep(2);
    mark = (await getToasts(app.page)).length;
    await app.press('F2', { note: "F2 / '+'" });
    await app.waitText('Create Item');
    await app.sleep(3);
  });

  await test.step('2. Look through every section of Create Item for a Salt / composition field', async () => {
    const found: string[] = [];
    const look = async (where: string) => {
      if (app.failed) return;
      const hits = await app.page.evaluate(() => ([...document.querySelectorAll('label, input, select, textarea')] as HTMLElement[])
        // 17-Dec-2026 (r9): count only what a user can see - in the window and not covered (a hidden '#salt' node with no
        // label was counted in every section while no Salt field is on the screen)
        .filter((e) => {
          const r = e.getBoundingClientRect();
          if (r.width < 2 || r.height < 2 || r.bottom <= 0 || r.right <= 0 || r.top >= innerHeight || r.left >= innerWidth) return false;
          const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return !!top && (top === e || e.contains(top) || top.contains(e));
        })
        .map((e) => `${e.id || ''} ${(e.getAttribute('formcontrolname') || '')} ${(e.getAttribute('placeholder') || '')} ${e.tagName === 'LABEL' ? (e.innerText || '') : ''}`.trim()));
      for (const h of hits) if (SALT.test(h)) found.push(`${where}: ${h}`);
    };
    await look('main section');
    // every section / tab of the form (Advance Info, Other Info, ...): click each and look again
    // section tabs of the form only: not the app's open-screen tabs (those carry a close 'x')
    const TAB = '//ul[contains(@class,"nav-tabs")]//li[not(.//*[contains(@class,"close")])]//a[normalize-space()]';
    const tabs = app.failed ? [] : await app.page.locator(`xpath=${TAB}`).allInnerTexts().catch(() => [] as string[]);
    for (const t of [...new Set(tabs.map((x) => x.trim()).filter((x) => x && x.length < 40))]) {
      await app.click(`xpath=(${TAB}[normalize-space()="${t}"])[1]`, { optional: true, note: `Section ${t}` });
      await app.sleep(1);
      await look(t);
    }
    await app.click('xpath=//*[contains(normalize-space(.),"Advance Info")][self::label or self::a or self::button or self::span][1]', { optional: true, note: 'Advance Info' });
    await app.sleep(1);
    await look('Advance Info');
    await app.screenshot('TC_GARM_029');
    // live 17-Dec-2026 (r3): Playwright called an off-view '#salt' node visible while the screenshot shows no Salt field;
    // check what a user can see: a #salt box inside the window and not covered by another element
    const saltSeen = app.failed ? false : await app.page.evaluate(() => [...document.querySelectorAll('#salt')].some((e) => {
      const r = (e as HTMLElement).getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || r.bottom <= 0 || r.right <= 0 || r.top >= innerHeight || r.left >= innerWidth) return false;
      const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return !!top && (top === e || e.contains(top) || top.contains(e));
    })).catch(() => false);
    await app.note(`#salt seen by a user: ${saltSeen}`);
    expect(saltSeen, 'no salt box on Create Item').toBe(false);
    expect(found, 'no Salt / composition field on Create Item (Salt Master = No for business type 8)').toEqual([]);
  });

  await test.step('3. Press Esc: the system navigates to the Dashboard', async () => {
    await app.press('Escape', { note: 'Esc' });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true, note: 'Leave without saving: Yes (when asked)' });
    await app.sleep(3);
    const said = (await getToasts(app.page)).slice(mark).map((t) => String(t.t ?? '')).join(' | ');
    await app.screenshot('TC_GARM_029_after_esc');
    const url = app.page.url();
    await app.note(`After Esc: ${url}`);
    expect(said, 'nothing is saved').not.toMatch(/saved successfully/i);
    expect(url, 'after Esc the system navigates to the Dashboard').toMatch(/\/dashboard/i);
    await os.home(app);
  });
});
