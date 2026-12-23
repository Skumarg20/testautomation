// TC_PUR_039: Each trade account (chemist, pharma, retail, grocery) can open Purchase > Return   (P2; scenario PRD-20)
// Source: test-cases/library/purchase.yaml + backend/config/case_details.json (the sheet steps below, word for word).
// Rewritten 16-Dec-2026 from the sheet steps; NOT run yet. The old AI script (never run) is overwritten.
// Selectors: side menu Purchase > Return (a[id^=menu-3-][title=Return]) and the 'Purchase Return debit Note List' from
// lib/outstandingMoreSteps.purchaseList and purchase/TC_PUR_030 (passed 19-Nov-2026); grid headers .ag-header-cell.
// Test data: none (the sheet: "No data needed"); nothing is saved.
// Data notes: companies QA Chemist, QA Pharma Distribution, QA Billing General, QA Grocery (the sheet / YAML list; the
// optional "if time allows" companies are not included). Batch / Expiry columns are checked for chemist and pharma.
// Not destructive (read only).
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const COMPANIES: [string, boolean][] = [
  ['QA Chemist', true], ['QA Pharma Distribution', true], ['QA Billing General', false], ['QA Grocery', false],
];

type Seen = { heads: string[]; said: string };

/** Steps 1-4 in `company`: open it, Purchase > Return list, Create/F2 -> Select Party, Esc; the grid headers and what
 *  the app said are returned; the tab is closed. */
async function openReturnIn(app: App, company: string): Promise<Seen> {
  await os.home(app);
  await app.useCompany(company);
  const toasts = os.watchToasts(app);
  await os.home(app);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-2-")]', { note: 'Side menu: fold the other group' });
  await app.sleep(2);
  await app.click('xpath=//a[contains(@class,"dropdown-toggle") and starts-with(@href,"#menu-3-")]', { note: 'Side menu: Purchase' });
  await app.sleep(2);
  await app.assertVisible('xpath=//a[starts-with(@id,"menu-3-") and @title="Return"]', { note: `${company}: Purchase > Return is shown` });
  await app.click('xpath=//a[starts-with(@id,"menu-3-") and @title="Return"]', { note: 'Purchase > Return' });
  await app.waitText('Purchase Return debit Note List');
  await app.sleep(2);
  await app.press('F2', { note: 'Create/F2' });
  await app.sleep(2);
  await app.clickText('Start Manual Entry', { optional: true, insideModal: true });
  await app.waitText('Select Party');
  await app.assertVisible('xpath=//*[contains(normalize-space(text()),"Purchase Return Debit Note 1")]', { note: "the entry tab is named 'Purchase Return Debit Note 1'" });
  await app.press('Escape', { note: 'Esc: close Select Party' });
  await app.sleep(1.5);
  const heads = (await app.page.locator('.ag-header-cell').allInnerTexts().catch(() => [])).map((h) => h.trim()).filter(Boolean);
  await app.note(`${company}: grid columns ${heads.join(' | ')}`);
  await app.screenshot(`TC_PUR_039_${company.replace(/\W+/g, '_')}`);
  const said = `${await toasts()} ${(await om.windowsText(app)).replace(/\s+/g, ' ')}`.trim();
  await os.home(app);   // close the tab (no save)
  return { heads, said };
}

/** Step 5 checks for one company. */
function checkColumns(company: string, batchTrade: boolean, s: Seen): void {
  if (batchTrade) {
    expect(s.heads.some((h) => /^Batch/i.test(h)), `${company} (chemist / pharma) shows the Batch column`).toBe(true);
    expect(s.heads.some((h) => /^Exp/i.test(h)), `${company} (chemist / pharma) shows the Expiry column`).toBe(true);
  }
  expect(s.said, `no error message in ${company}`).not.toMatch(/error|went wrong|not found|access denied|not authori/i);
}

test('Each trade account can open Purchase > Return → QA Chemist, QA Pharma Distribution, QA Billing General, QA Grocery: Purchase > Return is shown and opens its list, Create/F2 opens Select Party in the tab \'Purchase Return Debit Note 1\'; chemist / pharma show Batch and Expiry; no error anywhere',
  { tag: ['@TC_PUR_039', '@p2', '@purchase', '@purchase-return', '@trades'] }, async ({ app }) => {
  app.meta({ id: 'TC_PUR_039', createsData: false });
  const [first, firstBatch] = COMPANIES[0];
  let seen: Seen = { heads: [], said: '' };

  await test.step('1. Open the first company (QA Chemist) from the company selector', async () => {
    await app.useCompany(first);
  });

  await test.step("2-4. Open the left menu Purchase and look for 'Return'; click Return, the 'Purchase Return debit Note List' opens; click Create/F2, the 'Select Party' window opens; press Esc and close the tab", async () => {
    seen = await openReturnIn(app, first);
  });

  await test.step('5. Note the columns of the grid for this trade (Batch, Expiry for chemist/pharma; parameter window for garment)', async () => {
    checkColumns(first, firstBatch, seen);
  });

  await test.step('6. Repeat steps 1-5 for each QA company', async () => {
    for (const [company, batchTrade] of COMPANIES.slice(1)) checkColumns(company, batchTrade, await openReturnIn(app, company));
  });

  await os.home(app);
});
