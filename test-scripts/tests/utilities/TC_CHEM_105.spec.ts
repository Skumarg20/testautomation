// TC_CHEM_105: PharmaNxt title reads "PHARMANXT - FREE DRUG HELPLINE(BETA VERSION !)"   (P3)
// Source: test-cases/trades/trade_chemist_pharma.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Live (passed 18-Nov-2026, TC_CHEM_106 / TC_COTH_161): header 'Drug Helpline' shows 'PharmaNxt - Free Drug Helpline (Beta
// Version !)'; search box #SearchBox; rows col-id Item_Name. The popup title is sharedData.Title
// (search-item-window.component.ts:258). The sheet accepts both spellings: 'PHARMANXT - FREE DRUG HELPLINE(BETA VERSION !)'
// or the translated 'PharmaNxt - Free Drug Helpline (Beta Version !)' - matched case-blind, with or without the space
// before '('.
// The popup title = the title / header of the newest window opened by the double-click (or, when the details open as
// a page, its heading).
// Company: QA GST Chemist (registered with PharmaNxt, live; the sheet's 'QA Chemist').
// Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';

const ROW = 'xpath=(//div[@role="row"]//div[@col-id="Item_Name"][starts-with(normalize-space(.),"PARA")])[1]';
const TITLE = /pharmanxt - free drug helpline ?\(beta version !\)/i;

test('PharmaNxt title reads "PHARMANXT - FREE DRUG HELPLINE(BETA VERSION !)"',
  { tag: ['@TC_CHEM_105', '@p3', '@utilities', '@drug_helpline'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_105', createsData: false });
  let modalsBefore = 0;
  let urlBefore = '';

  await test.step("1. Click the header icon 'Drug Helpline' (/pharmanxt)", async () => {
    await app.useCompany('QA GST Chemist');
    await os.home(app);
    await app.clickText('Drug Helpline', { note: 'Header: Drug Helpline' });
    await app.waitText('PharmaNxt - Free Drug Helpline');
    await app.sleep(2);
    await app.click('#SearchBox', { note: 'Find Item' });
    for (const k of 'para') await app.press(k);
    await app.sleep(5);
    await app.assertVisible(ROW, { note: 'items listed' });
    modalsBefore = await app.page.locator('ngb-modal-window:visible').count();
    urlBefore = app.page.url();
  });

  await test.step('2. Open any popup from the item list (e.g. double-click an item)', async () => {
    await app.dblclick(ROW, { note: 'Double-click an item' });
    await app.sleep(5);
    await app.screenshot('TC_CHEM_105_popup');
  });

  await test.step('3. Read the popup title', async () => {
    if (app.failed) return;
    const modals = app.page.locator('ngb-modal-window:visible');
    let title = '';
    if ((await modals.count()) > modalsBefore) {
      title = ((await modals.last().locator('.modal-title, .modal-header, h1, h2, h3, h4, h5').first().innerText().catch(() => ''))
        || (await modals.last().innerText().catch(() => '')).split('\n')[0]).replace(/\s+/g, ' ').trim();
    } else {
      // no window: the details must have opened as their own page (else the list's own heading would be read)
      expect(app.page.url(), 'the double-click opened a popup or the item details page').not.toBe(urlBefore);
      title = (await app.page.locator('h1, h2, h3, h4, h5, .modal-title, .page-title, [class*="title"]').allInnerTexts())
        .map((t) => t.replace(/\s+/g, ' ').trim()).find((t) => TITLE.test(t)) ?? '';
    }
    await app.note(`popup title: ${title}`);
    expect(title, "title reads 'PHARMANXT - FREE DRUG HELPLINE(BETA VERSION !)' / 'PharmaNxt - Free Drug Helpline (Beta Version !)'").toMatch(TITLE);
  });

  await os.home(app);
});
