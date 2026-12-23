// TC_CPUR_018: 'Ask Purchase Type at the time of Billing?' = Yes shows Purchase Type; Spacebar opens Purchase Master   (P2)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: the bill's Settings (cog) #aControlRoomSetting and its 'Advance Setting' tab through app.formSetting
// (lib/app.ts; accounting/TC_CACC_125); the Purchase Type box input[id^="txtSaleType"] (backend/knowledge/purchase.yaml
// 'Type: txtSaleType<n> (purchase type)', not seen live); 'Purchase Master' window (sheet / careportal 296612).
// The cog setting is the company's Control Room row 'Ask Purchase Type at the time of Billing?' (CR 129): changed from
// the cog as the sheet says, so the fixture does not know it - the value read first is put back in the clean-up.
// Company: QA Billing General (the sheet's company). Test data: none (at least one purchase type exists in Purchase
// Master - the window must list one).
// Not destructive: the bill is closed with Esc + Yes, nothing is saved; a company setting is changed and put back.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';

const LABEL = 'Ask Purchase Type at the time of Billing?';
const TYPE = 'input[id^="txtSaleType"] >> visible=true';
const MASTER = 'xpath=(//ngb-modal-window[contains(.,"Purchase Master")])[last()]';

/** Value of a setting in the bill's Settings (cog) window; the window is closed again. */
async function screenSetting(app: App, label: string): Promise<string> {
  if (app.failed) return '';
  await app.click('#aControlRoomSetting', { note: 'Settings (cog) icon' });
  const sel = app.page.locator(`xpath=//*[normalize-space(text())="${label}"]/ancestor::*[.//select][1]//select`).first();
  if (!(await sel.isVisible().catch(() => false))) await app.clickText('Advance Setting', { optional: true });
  await sel.waitFor({ state: 'visible', timeout: 8000 });
  const v = await sel.evaluate((e) => { const x = e as HTMLSelectElement; return x.options[x.selectedIndex] ? x.options[x.selectedIndex].text.trim() : ''; });
  await app.page.evaluate(`() => { const b = [...document.querySelectorAll('button.itemcontrolClose')].find(e => {
    const r = e.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= window.innerWidth; }); if (b) b.click(); }`);
  await app.sleep(1);
  await app.note(`${label} is ${v}`);
  return v;
}

test("'Ask Purchase Type at the time of Billing?' = Yes shows Purchase Type; Spacebar opens Purchase Master → Purchase > Bill > Create → Settings (cog) > Advance Setting: Yes → 'Purchase Type' field shown → Spacebar: 'Purchase Master' lists types, the chosen type fills the field → No: the field is not shown → nothing saved",
  { tag: ['@TC_CPUR_018', '@p2', '@purchase', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_018', createsData: false });
  let original = '';
  let toasts: () => Promise<string> = async () => '';

  try {
    await test.step('1. Log in and open company QA Billing General', async () => {
      await app.useCompany('QA Billing General');
      toasts = os.watchToasts(app);
    });

    await test.step('2. Open Purchase > Bill and click Create (F2)', async () => {
      await pur.newPurchaseBill(app);
    });

    await test.step("3. Click the Settings (cog) icon in the purchase bill window: the 'Purchase Bill Setting' window opens", async () => {
      await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close Select Party (the cog is on the bill)' });
      await app.sleep(1);
      original = await screenSetting(app, LABEL);
    });

    await test.step("4. Open 'Advance Setting', set 'Ask Purchase Type at the time of Billing?' = Yes and press Esc", async () => {
      await app.formSetting(`${LABEL} = Yes`);
      await app.press('Escape', { optional: true, ifText: LABEL });
      await app.sleep(1.5);
    });

    await test.step("5. Look at the bill header for the 'Purchase Type' field", async () => {
      await app.screenshot('TC_CPUR_018_yes');
      await app.assertVisible(TYPE, { note: "With Yes: a 'Purchase Type' field appears in the bill" });
    });

    let picked = '';
    await test.step('6. Move the cursor to Purchase Type and press Spacebar', async () => {
      await app.click(TYPE, { note: 'Purchase Type' });
      await app.press('Space', { target: TYPE, note: 'Spacebar' });
      await app.waitText('Purchase Master');
      await app.sleep(1.5);
      const rows = await app.page.locator(`${MASTER}//div[@role="row"][.//div[@col-id]]`).allInnerTexts().catch(() => [] as string[]);
      await app.note(`Purchase Master lists: ${rows.join(' || ')}`);
      expect(rows.length, "the 'Purchase Master' window lists purchase types").toBeGreaterThan(0);
      picked = rows[0].split('\n')[0].trim();
    });

    await test.step("7. Pick a type in the 'Purchase Master' window and press Enter", async () => {
      await app.click(`${MASTER}//div[@role="row"][.//div[@col-id]][1]//div[@col-id][1]`, { insideModal: true, note: `Type ${picked}` });
      await app.press('Enter');
      await app.sleep(2);
      const got = (await app.page.locator(TYPE).first().inputValue().catch(() => '')).trim();
      expect(got, `the chosen type '${picked}' fills the field`).toBe(picked);
    });

    await test.step('8. Set the setting back to No (Esc) and look at the header again', async () => {
      await app.formSetting(`${LABEL} = No`);
      await app.press('Escape', { optional: true, ifText: LABEL });
      await app.sleep(1.5);
      await app.screenshot('TC_CPUR_018_no');
      await app.assertNotVisible(TYPE, { note: 'With No: the Purchase Type field is not shown' });
    });
  } finally {
    await test.step('9. Press Esc (Close) and answer Yes to close the bill without saving', async () => {
      await app.cleanup(async () => {
        // a passed run ends on No (step 8): only another starting value, or a failed run, needs it here
        if (original && (app.failed || original !== 'No')) {
          await pur.newPurchaseBill(app);
          await app.formSetting(`${LABEL} = ${original}`, { note: `put the setting back to ${original}` });
        }
        await pur.leaveBill(app);
      });
      if (!app.failed) expect(await toasts(), 'nothing is saved').not.toMatch(/saved successfully/i);
    });
  }
});
