// TC_GARM_027: Group Master field list matches the design (warranty fields, AMC, category)   (P3; QA Garment)
// Source: test-cases/trades/trade_garment.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Screens / selectors: side-menu search 'Master / Inventory Master / Multi Group', F2, #txtisParameter (Parameter Wise),
// #txtserialwise (Serial No. Wise) and the 'Sale Warranty Period' label (masters/TC_MCAU_016, TC_MCAU_026, TC_GARM_013).
// KB (backend/knowledge/trades.yaml Parameter Inventory Configuration): Warranty, Purchase Warranty, Installation Warranty
// fields of the group form; GroupMaster columns PurWarranty, Warranty, InstWarranty, Amc.
// QUESTION: the KB field list of the group form has no 'AMC' field (only the GroupMaster column Amc) and gives
// Installation Warranty for trade 19 only; the sheet's expected says Warranty / AMC fields belong to Serial No. Wise, so the
// spec asserts a Warranty field AND an AMC field on Serial No. Wise.
// Test data: none (read-only; the window is closed without saving).
// Written 16-Dec-2026 from the sheet steps; 28-Dec-2026 labels read as leaf texts (check box captions). Live status: artifacts/tracker_2026-12-28/STATUS.md.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import { getToasts } from '../../lib/safety';

const CO = 'QA Garment';
const WARRANTY = /(sale|purchase|installation)?\s*warranty/i;
const AMC = /\bAMC\b/;

async function menu(app: App, search: string, path: string): Promise<void> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', search, { insideModal: true, note: `Menu search: ${search}` });
  await app.sleep(2);
  await app.click(`xpath=//p[normalize-space()="${path}"]`, { insideModal: true, note: path });
  await app.sleep(3);
}

/** Visible field labels of the open group form. */
async function labels(app: App): Promise<string[]> {
  if (app.failed) return [];
  await app.sleep(1.5);
  // live 28-Dec-2026: the warranty / AMC captions next to their check boxes are not <label> elements, so every visible
  // leaf text of the group form (the block around #txtGroupname) is read
  return app.page.evaluate(() => {
    const g = document.querySelector('#txtGroupname');
    let root: Element = document.body;
    for (let e = g?.parentElement; e; e = e.parentElement) { if ((e as HTMLElement).innerText?.includes('Serial No. Wise') && e.querySelectorAll('input').length > 3) { root = e; break; } }
    return ([...root.querySelectorAll('*')] as HTMLElement[])
      .filter((e) => e.getClientRects().length && e.offsetParent !== null && ![...e.childNodes].some((c) => c.nodeType === 1 && ((c as HTMLElement).innerText || '').trim())
        && !e.closest('.ag-root, [role=grid], nav, aside'))
      .map((e) => (e.innerText || '').replace(/\s+/g, ' ').trim()).filter((t) => t && t.length < 60);
  });
}

test('Group Master field list matches the design (warranty fields, AMC, category)',
  { tag: ['@TC_GARM_027', '@p3', '@masters', '@multi-group'] }, async ({ app }) => {
  app.meta({ id: 'TC_GARM_027', createsData: false });
  let mark = 0;

  await test.step("1. Open Master > Inventory Master > Multi Group and click '+' (Create)", async () => {
    await app.useCompany(CO);
    await menu(app, 'Multi Group', 'Master / Inventory Master / Multi Group');
    await app.waitText('Group Master', { note: "Multi Group list (screen 'Group Master', live 23-Dec-2026)" });
    mark = (await getToasts(app.page)).length;
    await app.press('F2', { note: "'+' (Create)" });
    await app.sleep(2);
  });

  await test.step("2. The 'Multi Group' (Group Master) window opens", async () => {
    await app.assertVisible('#txtGroupname', { note: 'Group Name box' });
    await app.assertVisible('#txtisParameter', { note: 'Parameter Wise option' });
    await app.assertVisible('#txtserialwise', { note: 'Serial No. Wise option' });
  });

  await test.step("3. Look at the fields with 'Parameter Wise' selected", async () => {
    await app.click('#txtisParameter', { note: 'Parameter Wise' });
    const l = await labels(app);
    await app.note(`Parameter Wise labels: ${l.join(' | ')}`);
    await app.screenshot('TC_GARM_027_parameter');
    expect(l.filter((x) => WARRANTY.test(x)), 'Parameter Wise shows no Sale / Purchase / Installation Warranty field').toEqual([]);
    expect(l.filter((x) => AMC.test(x)), 'Parameter Wise shows no AMC field').toEqual([]);
  });

  await test.step("4. Switch to 'Serial No. Wise' and look at the fields", async () => {
    await app.click('#txtserialwise', { note: 'Serial No. Wise' });
    const l = await labels(app);
    await app.note(`Serial No. Wise labels: ${l.join(' | ')}`);
    await app.screenshot('TC_GARM_027_serial');
    expect(l.some((x) => WARRANTY.test(x)), 'the Warranty fields belong to the Serial No. Wise configuration').toBe(true);
    expect(l.some((x) => AMC.test(x)), 'the AMC field belongs to the Serial No. Wise configuration').toBe(true);   // QUESTION above
  });

  await test.step('5. Close without saving', async () => {
    await app.press('Escape', { note: 'Close' });
    await app.sleep(1.5);
    await app.click('#btnYes', { optional: true, insideModal: true, note: 'Leave without saving: Yes' });
    await app.sleep(2);
    const said = (await getToasts(app.page)).slice(mark).map((t) => String(t.t ?? '')).join(' | ');
    expect(said, 'nothing is saved').not.toMatch(/saved successfully/i);
    await os.home(app);
  });
});
