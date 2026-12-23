// TC_COTH_106: Integrations page lists the marketplace cards Amazon, Flipkart, Meesho, Myntra and Shopify   (P3)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Where: Control Room > Integrations (left tab, live in lib/crUi.ts header) > E-commerce. code-kb: ControlRoomIntigeartion
// (controlroomIntigeration.ts:301-1174) holds amazon / flipcart / meesho / myntra and openShopify; MB_Vinculum.docx 1.4
// (Control Room Integrations > E-commerce tab). Control Room opened with lib/crUi.ts openControlRoom (live).
// A card = the smallest block holding the marketplace name and a button; its button must read Registration or Manage.
// "Nothing is registered": no card button is clicked, and leaving the Control Room with Esc asks nothing ('Save
// Changes ?' would mean something changed - crUi.ts: Esc with nothing changed goes straight to /dashboard).
// Company: QA GST Billing General (os.COMPANY). Test data: none. Not destructive.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as ui from '../../lib/crUi';

const MARKETS = ['Amazon', 'Flipkart', 'Meesho', 'Myntra', 'Shopify'];

test('Integrations page lists the marketplace cards Amazon, Flipkart, Meesho, Myntra and Shopify',
  { tag: ['@TC_COTH_106', '@p3', '@utilities', '@integrations'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_106', createsData: false });

  await test.step('1. Log in and open the company', async () => {
    await app.useCompany(os.COMPANY);
    await os.home(app);
  });

  await test.step('2. Open Control Room > Integrations > E-commerce tab (or the utilities page that lists marketplaces)', async () => {
    await ui.openControlRoom(app);
    await app.click('xpath=(//*[self::a or self::li or self::span or self::div][normalize-space(text())="Integrations"])[1]', { note: 'Integrations' });
    await app.sleep(2);
    await app.click('xpath=(//*[self::a or self::li or self::span or self::button or self::div][translate(normalize-space(text()),"ECOMMRC-","ecommrc-")="e-commerce" or translate(normalize-space(text()),"ECOMMRC","ecommrc")="ecommerce"])[1]', { note: 'E-commerce tab' });
    await app.sleep(2);
  });

  await test.step('3. Look at the cards shown', async () => {
    await app.screenshot('TC_COTH_106');
    const cards = await app.page.evaluate((names) => {
      const all = ([...document.querySelectorAll('body *')] as HTMLElement[]).filter((e) => e.getClientRects().length);
      return names.map((n) => {
        const label = all.find((e) => e.childElementCount === 0 && (e.innerText || '').trim().toLowerCase() === n.toLowerCase())
          ?? all.find((e) => e.tagName === 'IMG' && new RegExp(n, 'i').test(`${e.getAttribute('alt') || ''} ${e.getAttribute('src') || ''}`));
        let card: HTMLElement | null = label ?? null;
        while (card && !card.querySelector('button, a.btn')) card = card.parentElement;
        const btns = card ? ([...card.querySelectorAll('button, a.btn')] as HTMLElement[]).map((b) => (b.innerText || '').trim()) : [];
        // the card must not be a block that holds every marketplace (then it is the whole page, not one card)
        const many = card ? names.filter((m) => new RegExp(m, 'i').test(card!.innerText || '')).length : 0;
        return { name: n, found: !!label, buttons: btns, ownCard: many <= 1 };
      });
    }, MARKETS);
    await app.note(`cards: ${JSON.stringify(cards)}`);
    for (const c of cards) {
      expect(c.found, `card for ${c.name} is shown`).toBe(true);
      expect(c.ownCard, `${c.name} has its own card`).toBe(true);
      expect(c.buttons.some((b) => /^(registration|register|manage)$/i.test(b)), `${c.name} card has a Registration / Manage button`).toBe(true);
    }
  });

  await test.step('4. Do not click Registration', async () => {
    await app.press('Escape', { note: 'Leave the Control Room without clicking anything' });
    await app.sleep(2);
    await app.assertNoText('Save Changes ?', { note: 'nothing is registered / changed: Esc asks nothing' });
  });

  await os.home(app);
});
