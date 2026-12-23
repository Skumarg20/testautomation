// TC_CHEM_107: PharmaNxt item double-click shows alternatives, parties carrying it and salt information   (P2)
// Source: test-cases/trades/trade_chemist_pharma.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Live (passed 18-Nov-2026, TC_CHEM_106 / TC_COTH_161): header 'Drug Helpline' -> 'PharmaNxt - Free Drug Helpline (Beta
// Version !)', search box #SearchBox, rows col-id Item_Name. Item details (openItemWiseSearch, /pharmanxt/pnext) and the
// salt popup headings 'How it Works', 'Dosage', 'Side Effect' + 'Back' from backend/knowledge/extra/masters_c.yaml and the
// sheet (template-analysis 4.5). The salt info is opened by clicking the first salt entry (text containing 'salt' or a
// salt link inside the details).
// The details are read from the details window, or (a page) from the texts the double-click added to the page.
// QUESTION: the details / salt layout was never recorded; selectors are by visible words only.
// Company: QA GST Chemist (registered with PharmaNxt, live; the sheet's 'QA Chemist').
// Test data: none (PharmaNxt's own drug list). Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const ROW = 'xpath=(//div[@role="row"]//div[@col-id="Item_Name"][starts-with(normalize-space(.),"PARACETAMOL") or starts-with(normalize-space(.),"PARA")])[1]';

async function leaves(app: App): Promise<string[]> {
  return app.page.evaluate(() => ([...document.querySelectorAll('body *')] as HTMLElement[])
    .filter((e) => e.childElementCount === 0 && e.getClientRects().length)
    .map((e) => (e.innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean));
}

/** Text of the newest window, else the texts not in `before`. */
async function added(app: App, before: string[]): Promise<string> {
  const modal = ((await app.page.locator('ngb-modal-window:visible').last().innerText().catch(() => '')) || '').replace(/\s+/g, ' ');
  if (modal) return modal;
  const seen = new Set(before);
  return (await leaves(app)).filter((t) => !seen.has(t)).join(' | ');
}

test('PharmaNxt item double-click shows alternatives, parties carrying it and salt information',
  { tag: ['@TC_CHEM_107', '@p2', '@utilities', '@drug_helpline'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_107', createsData: false });
  let list: string[] = [];
  let details: string[] = [];

  await test.step("1. Click 'Drug Helpline' (/pharmanxt)", async () => {
    await app.useCompany('QA GST Chemist');
    await os.home(app);
    await app.clickText('Drug Helpline', { note: 'Header: Drug Helpline' });
    await app.waitText('PharmaNxt - Free Drug Helpline');
    await app.sleep(2);
  });

  await test.step('2. In the item list search a common drug (e.g. paracetamol)', async () => {
    await app.click('#SearchBox', { note: 'Find Item' });
    for (const k of 'paracetamol') await app.press(k);
    await app.sleep(5);
    await app.assertVisible(ROW, { note: 'paracetamol items are listed' });
    list = await leaves(app);
  });

  await test.step('3. Double-click the item', async () => {
    await app.dblclick(ROW, { note: 'Double-click the item' });
    await app.sleep(5);
    await app.screenshot('TC_CHEM_107_details');
  });

  await test.step('4. Read the sections: alternatives, parties, salt', async () => {
    if (app.failed) return;
    const text = await added(app, list);
    await app.note(`details: ${text.slice(0, 600)}`);
    expect(text, 'the item details opened').not.toBe('');
    expect(text, 'alternative (substitute) products').toMatch(/substitute|alternat/i);
    expect(text, 'nearby parties carrying the item').toMatch(/part(y|ies)/i);
    expect(text, 'its salt(s)').toMatch(/salt/i);
    details = await leaves(app);
  });

  await test.step('5. Open the salt info and read Dosage / Side Effects', async () => {
    if (app.failed) return;
    await app.click('xpath=(//*[not(*)][contains(translate(normalize-space(.),"SALT","salt"),"salt")][not(ancestor::*[contains(@class,"ag-header")])])[last()]', { note: 'Salt info' });
    await app.sleep(3);
    const text = await added(app, details);
    await app.note(`salt info: ${text.slice(0, 600)}`);
    await app.screenshot('TC_CHEM_107_salt');
    expect(text, "salt info shows 'How it Works'").toMatch(/how it works/i);
    expect(text, 'salt info shows Dosage').toMatch(/dosage/i);
    expect(text, 'salt info shows Side Effects').toMatch(/side effect/i);
    await app.press('Escape', { optional: true, ifText: 'How it Works', note: 'Close the salt info' });
    await app.sleep(1);
  });

  await test.step("6. Click 'Back'", async () => {
    await app.click('xpath=(//*[self::button or self::a or self::span][normalize-space()="Back"])[last()]', { note: 'Back' });
    await app.sleep(3);
    await app.assertVisible('#SearchBox', { note: "'Back' returns to the item list" });
    await app.assertVisible('xpath=//div[contains(@class,"ag-header-cell")][normalize-space()="Item Name"]', { note: 'the item list grid' });
  });

  await os.home(app);
});
