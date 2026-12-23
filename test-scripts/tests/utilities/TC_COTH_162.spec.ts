// TC_COTH_162: Double-click an item in Drug Helpline shows alternatives, nearby parties and salts   (P3)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Live (passed 18-Nov-2026): header 'Drug Helpline' opens 'PharmaNxt - Free Drug Helpline (Beta Version !)' with the search
// box #SearchBox ('Find Item'); 2 characters show 'No Rows To Show', 3+ list rows (col-id Item_Name) - TC_CHEM_106,
// TC_COTH_161. Double-click a row -> item wise details (openItemWiseSearch; ItemParty for parties; salt info with How it
// Works / Dosage / Side Effect) - backend/knowledge/extra/masters_b.yaml + masters_c.yaml (/pharmanxt/pnext).
// The details are the texts that the double-click adds to the page (the grid's own 'Substitute' heading does not count): substitutes (Substitute / Alternat...), parties (Party / Parties) with an address and a
// phone (a 10-digit number or Phone / Mobile / Contact), salts (Salt).
// QUESTION: the details layout was never recorded; the words above come from code-kb.
// Company: QA GST Chemist (registered with PharmaNxt: TC_CHEM_106 passed there; the sheet says QA Chemist).
// Test data: none (PharmaNxt's own drug list). Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

/** Visible leaf texts of the page now. */
async function leaves(app: App): Promise<string[]> {
  return app.page.evaluate(() => ([...document.querySelectorAll('body *')] as HTMLElement[])
    .filter((e) => e.childElementCount === 0 && e.getClientRects().length)
    .map((e) => (e.innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean));
}

const ROW = 'xpath=(//div[@role="row"]//div[@col-id="Item_Name"][starts-with(normalize-space(.),"PARA")])[1]';
const COLUMNS = ['Item Name', 'Strength', 'Type', 'Packing', 'Mrp', 'Company', 'HSN Code', 'GST%', 'Substitute', 'Google'];

test('Double-click an item in Drug Helpline shows alternatives, nearby parties and salts',
  { tag: ['@TC_COTH_162', '@p3', '@utilities', '@drug_helpline'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_162', createsData: false });
  let item = '';
  let before: string[] = [];

  await test.step("1. Click the 'Drug Helpline' icon", async () => {
    await app.useCompany('QA GST Chemist');
    await os.home(app);
    await app.clickText('Drug Helpline', { note: 'Header: Drug Helpline' });
    await app.waitText('PharmaNxt - Free Drug Helpline');
    await app.sleep(2);
  });

  await test.step("2. In the search box type 3 or more letters, e.g. 'para'", async () => {
    await app.click('#SearchBox', { note: 'Find Item' });
    await app.press('p');
    await app.press('a');
    await app.sleep(4);
    await app.assertVisible('xpath=//*[normalize-space()="No Rows To Show"]', { note: 'search starts only from 3 characters: 2 give no rows' });
    await app.press('r');
    await app.press('a');
    await app.sleep(5);
    await app.assertVisible(ROW, { note: "3+ characters: items starting 'PARA' are listed" });
  });

  await test.step('3. Read the grid (Item Name, Strength, Type, Packing, Mrp, Company, HSN Code, GST%, Substitute, Google)', async () => {
    for (const c of COLUMNS) await app.assertVisible(`xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="${c}"]`, { note: `column ${c}` });
    item = (await app.page.locator(ROW).first().innerText().catch(() => '')).trim();
    await app.note(`item to open: ${item}`);
    before = await leaves(app);   // the item list as it is: only what the double-click adds is read as 'details'
  });

  await test.step('4. Double-click an item row', async () => {
    await app.dblclick(ROW, { note: `Double-click ${item}` });
    await app.sleep(5);
    await app.screenshot('TC_COTH_162_details');
  });

  await test.step('5. Read the details: alternatives, parties, salts', async () => {
    if (app.failed) return;
    // a details window: its whole text; else (a page) only the texts the double-click added
    const modal = ((await app.page.locator('ngb-modal-window:visible').last().innerText().catch(() => '')) || '').replace(/\s+/g, ' ');
    const seen = new Set(before);
    const text = modal || (await leaves(app)).filter((t) => !seen.has(t)).join(' | ');
    expect(text, 'the double-click opened the item details').not.toBe('');
    await app.note(`details text: ${text.slice(0, 600)}`);
    expect(text, 'details show substitute (alternative) products').toMatch(/substitute|alternat/i);
    expect(text, 'details show parties carrying the item').toMatch(/part(y|ies)/i);
    expect(text, 'parties are listed with their address').toMatch(/address/i);
    expect(text, 'parties are listed with their phone').toMatch(/phone|mobile|contact|\b[6-9]\d{9}\b/i);
    expect(text, 'details show salt information').toMatch(/salt/i);
  });

  await os.home(app);
});
