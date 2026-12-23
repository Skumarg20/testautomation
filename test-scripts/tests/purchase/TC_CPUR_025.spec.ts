// TC_CPUR_025: Mode of Payment required in Purchase default is No for every trade   (P3)
// Source: test-cases/trades/common_purchase_stock.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Written 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is replaced.
// Selectors: Control Room read through lib/controlRoom.readSetting (row cache dropped per company with forgetRows);
// the purchase bill's Settings (cog) #aControlRoomSetting, 'Mode of Payment' select (backend/knowledge/purchase.yaml
// txtModeOfPaymentPurchase; read as app.formSetting finds it); new bill / leave from lib/purchaseSteps.ts.
// Companies: the sheet's eight QA trade companies. Every company is read and the results are compared at the end, so
// one company's value does not hide the others'.
// QUESTION: expected 2 ('no Mode of Payment window opens on purchase save until it is set to Yes') needs a save, but
// the case is read-only; it is covered by the 'Mode of Payment' value of the bill's own settings (No) - not by a save.
// Test data: none. Not destructive: read-only (both windows are closed with Esc, nothing is changed or saved).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as cr from '../../lib/controlRoom';
import * as os from '../../lib/outstandingSteps';
import * as pur from '../../lib/purchaseSteps';

const COMPANIES = ['QA Chemist', 'QA Pharma Distribution', 'QA Billing General', 'QA Grocery', 'QA Garment', 'QA Mobile Trade',
  'QA Computer Hardware', 'QA Automobile'];
const CR_LABEL = 'Mode of Payment required in Purchase';
const BILL_LABEL = 'Mode of Payment';

/** Value of a setting in the bill's Settings (cog) window; the window is closed again (nothing changed). */
async function screenSetting(app: App, label: string): Promise<string> {
  if (app.failed) return '';
  await app.click('#aControlRoomSetting', { note: 'Settings (cog) icon' });
  const sel = app.page.locator(`xpath=//*[normalize-space(text())="${label}"]/ancestor::*[.//select][1]//select`).first();
  if (!(await sel.isVisible().catch(() => false))) await app.clickText('Advance Setting', { optional: true });
  await sel.waitFor({ state: 'visible', timeout: 8000 });
  const v = await sel.evaluate((e) => { const x = e as HTMLSelectElement; return x.options[x.selectedIndex] ? x.options[x.selectedIndex].text.trim() : ''; });
  await app.press('Escape', { note: 'Esc (no change)' });
  await app.sleep(1);
  await app.page.evaluate(`() => { const b = [...document.querySelectorAll('button.itemcontrolClose')].find(e => {
    const r = e.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= window.innerWidth; }); if (b) b.click(); }`);
  await app.sleep(1);
  await app.note(`${label} is ${v}`);
  return v;
}

/** Steps 2-4 for the open company: the Control Room value and the bill's own 'Mode of Payment'. */
async function readBoth(app: App, company: string): Promise<{ cr: string; bill: string }> {
  cr.forgetRows();
  const crv = (await cr.readSetting(app.page, CR_LABEL)).value;
  await app.note(`${company}: Control Room '${CR_LABEL}' = ${crv}`);
  await pur.newPurchaseBill(app);
  await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close Select Party (the cog is on the bill)' });
  await app.sleep(1);
  const bill = await screenSetting(app, BILL_LABEL);
  await pur.leaveBill(app);
  return { cr: crv, bill };
}

test('Mode of Payment required in Purchase default is No for every trade → each QA trade company: Control Room shows No and the purchase bill Settings show Mode of Payment = No',
  { tag: ['@TC_CPUR_025', '@p3', '@purchase', '@settings'] }, async ({ app }) => {
  app.meta({ id: 'TC_CPUR_025', createsData: false });
  const seen: Record<string, { cr: string; bill: string }> = {};

  try {
    await test.step('1. Log in and open QA Chemist', async () => {
      await app.useCompany(COMPANIES[0]);
    });

    await test.step("2-4. Open Control Room and search 'Mode of Payment'; read 'Mode of Payment required in Purchase'; open Purchase > Bill > Create, click the Settings icon and read 'Mode of Payment'; press Esc twice without changes", async () => {
      seen[COMPANIES[0]] = await readBoth(app, COMPANIES[0]);
    });

    await test.step('5. Repeat for every other QA trade company', async () => {
      for (const company of COMPANIES.slice(1)) {
        await app.useCompany(company);
        if (app.failed) break;
        seen[company] = await readBoth(app, company);
      }
    });

    await test.step("Expected: 'Mode of Payment required in Purchase' shows No in every trade; no Mode of Payment window until it is set to Yes", async () => {
      await app.note(`Values read: ${JSON.stringify(seen)}`);
      const want = Object.fromEntries(COMPANIES.map((c) => [c, { cr: 'No', bill: 'No' }]));
      expect(seen, 'every trade: Control Room No and bill setting Mode of Payment No').toEqual(want);
    });
  } finally {
    await app.cleanup(async () => {
      await pur.leaveBill(app);
      await os.home(app);
    });
  }
});
