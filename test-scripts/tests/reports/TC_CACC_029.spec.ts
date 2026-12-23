// TC_CACC_029: Inventory Report > Columnar Report lists Sale / Purchase Register, Order and Challan reports   (P3)
// Source: test-cases/trades/common_accounts_gst_reports.yaml (draft, no steps) + backend/config/case_details.json (the sheet
// steps below, word for word). KB: onedrive Custome_Sales_Report_v1.0 Fig 1.0, careportal:309531.
// Test data: none (a navigation case: tabs and menu entries only).
// Data notes: company QA GST Billing General (os.COMPANY; the sheet's QA Billing General). Tab names from the MenuMaster
// rows 'Accounts _Report', 'In_ventory Report', '_Statutory Report' (backend/knowledge/screens_index.yaml).
// TODO live: the 'Columnar Report' section heading of the Inventory Report tab (the entries are taken as the texts after it).
// Destructive: no.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

// ---------------------------------------------------------------- local helpers
/** Report (left menu): the 'Combined Report' window, tabs Accounts Report / Inventory Report / Statutory Report (as the
 *  passing gst/TC_CACC_060: openScreen('report'), then the tab and the entry by their text). */
async function combinedReport(app: App, tab?: string): Promise<void> {
  await os.home(app);
  await app.openScreen('report', { note: "Report in the left menu: the 'Combined Report' window" });
  await app.waitText('Accounts Report');
  await app.sleep(2);
  if (tab) {
    await app.clickText(tab, { note: `Tab '${tab}'` });
    await app.sleep(2);
  }
}

/** Click the entry `name` of the open Combined Report; with `section`, the first one after that heading (the same
 *  words are also in the side menu). TODO live: the section headings are taken from the sheet / careportal. */
async function reportEntry(app: App, name: string, section?: string): Promise<void> {
  const own = `not(ancestor::nav) and not(ancestor::*[contains(@class,"sidebar") or contains(@class,"side-menu")])`;
  const xp = section
    ? `xpath=//*[normalize-space(text())="${section}"]/following::*[normalize-space(text())="${name}"][${own}]`
    : `xpath=//*[normalize-space(text())="${name}"][${own}]`;
  await app.click(xp, { note: section ? `${section} > ${name}` : name });
  await app.sleep(4);
}

/** The text of the page outside the windows (titles, captions), spaces collapsed. */
async function pageText(app: App): Promise<string> {
  return ((await app.page.evaluate(() => {
    const c = document.body.cloneNode(true) as HTMLElement;
    c.querySelectorAll('ngb-modal-window, nav, .sidebar').forEach((e) => e.remove());
    return c.innerText || c.textContent || '';
  }).catch(() => '')) as string).replace(/\s+/g, ' ');
}
// ---------------------------------------------------------------- end of local helpers

test('Inventory Report > Columnar Report lists Sale / Purchase Register, Order and Challan reports',
  { tag: ['@TC_CACC_029', '@p3', '@reports', '@navigation'] }, async ({ app }) => {
  app.meta({ id: 'TC_CACC_029', createsData: false });

  await test.step('1. Log in and open the company named above', async () => {
    await app.useCompany(os.COMPANY);
  });

  await test.step("2. Click Report in the left menu: the 'Combined Report' window opens", async () => {
    await combinedReport(app);
  });

  await test.step('3. Read the tabs at the top and the search box', async () => {
    await app.screenshot('TC_CACC_029_tabs');
    for (const tab of ['Accounts Report', 'Inventory Report', 'Statutory Report']) {
      await app.assertVisible(`xpath=//*[normalize-space(text())="${tab}"]`, { note: `tab ${tab}` });
    }
    await app.assertVisible("xpath=//input[(contains(translate(@placeholder,'SEARCH','search'),'search') or @type='search') and not(@id='controlRoomSearchField')][not(ancestor::ngb-modal-window)]", { note: 'the search box' });
  });

  await test.step("4. Click the 'Inventory Report' tab", async () => {
    await app.clickText('Inventory Report', { note: "Tab 'Inventory Report'" });
    await app.sleep(2);
  });

  await test.step('5. Find the Columnar Report section and read its entries', async () => {
    await app.assertVisible('xpath=//*[normalize-space(text())="Columnar Report"]', { note: 'the Columnar Report section' });
    const entries = String(await app.page.evaluate(() => {
      const head = [...document.querySelectorAll('*')].find((e) => (e as HTMLElement).innerText?.trim() === 'Columnar Report' && e.children.length === 0) as HTMLElement | undefined;
      const box = head?.closest('div[class*="card"], section, ul, div[class*="col"]') || head?.parentElement?.parentElement;
      return (box as HTMLElement | null | undefined)?.innerText || '';
    }));
    await app.screenshot('TC_CACC_029_columnar');
    await app.note(`Columnar Report section: ${entries.replace(/\s+/g, ' ')}`);
    for (const e of ['Sale Register', 'Sale Order', 'Sale Challan', 'Purchase Register', 'Purchase Order', 'Purchase Challan']) {
      expect(entries, `Columnar Report lists ${e}`).toMatch(new RegExp(e.replace(' ', '\\s*'), 'i'));
    }
  });

  await os.home(app);
});
