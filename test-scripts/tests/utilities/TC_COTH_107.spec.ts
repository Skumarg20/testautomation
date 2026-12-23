// TC_COTH_107: Business WhatsApp plan view shows plan subscribed, activation, last payment, next renewal; Pay Now never clicked   (P3)
// Source: test-cases/trades/common_other_e2e.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Where: code-kb puts the WhatsApp provider / plan view (saveWhatsappProvider, goToSubscription, onPlanChange) in
// ControlRoomIntigeartion (controlroomIntigeration.ts) = Control Room > Integrations (left tab, lib/crUi.ts); the card
// caption 'Verified Bussines WhatsApp' (sic) and the fields Plan Subscribed, Activation Date, Last Payment, Next Renewal,
// Transaction ID come from app-utililitycomponent.md (sheet refs). A 'WhatsApp' sub-tab is clicked when the page has one.
// Expected is per company state (sheet): subscribed -> the five fields with real values (dates as dd-mm-yyyy / dd/mm/yyyy
// / dd Mon yyyy); new -> the 'Select Plan' step. The script reads which one the screen shows and asserts that branch.
// QUESTION: menu path and field layout are UNVERIFIED in the sheet; a value is read as the text right after its caption.
// "No payment page is opened": 'Pay Now' is never clicked; no new tab opens and the URL never has pay / checkout.
// Company: QA GST Billing General (os.COMPANY). Test data: none. Not destructive (nothing is clicked but the card).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as ui from '../../lib/crUi';

const FIELDS = ['Plan Subscribed', 'Activation Date', 'Last Payment', 'Next Renewal', 'Transaction ID'];
const DATE = /\b\d{2}[-/]\d{2}[-/]\d{4}\b|\b\d{1,2}[ -][A-Za-z]{3}[ -]\d{4}\b|\b\d{4}-\d{2}-\d{2}\b/;

test('Business WhatsApp plan view shows plan subscribed, activation, last payment, next renewal; Pay Now never clicked',
  { tag: ['@TC_COTH_107', '@p3', '@utilities', '@whatsapp'] }, async ({ app }) => {
  app.meta({ id: 'TC_COTH_107', createsData: false });
  const page = app.page;
  let pages = 0;

  await test.step('1. Log in and open the company', async () => {
    await app.useCompany(os.COMPANY);
    await os.home(app);
    pages = page.context().pages().length;
  });

  await test.step("2. Open the WhatsApp settings / plan page (Utilities, 'Verified Bussines WhatsApp' card)", async () => {
    await ui.openControlRoom(app);
    await app.click('xpath=(//*[self::a or self::li or self::span or self::div][normalize-space(text())="Integrations"])[1]', { note: 'Integrations' });
    await app.sleep(2);
    await app.click('xpath=(//*[self::a or self::li or self::span or self::button][contains(normalize-space(text()),"WhatsApp") or contains(normalize-space(text()),"Whatsapp")][not(contains(normalize-space(text()),"Bussines")) and not(contains(normalize-space(text()),"Business"))])[1]',
      { optional: true, note: 'WhatsApp tab (when the page has one)' });
    await app.sleep(1.5);
    await app.click('xpath=(//*[contains(normalize-space(text()),"Verified Bussines WhatsApp") or contains(normalize-space(text()),"Verified Business WhatsApp")])[1]', { note: "'Verified Bussines WhatsApp' card" });
    await app.sleep(3);
  });

  await test.step('3. Read the plan section', async () => {
    await app.screenshot('TC_COTH_107');
    const read = await page.evaluate((fields) => {
      const all = ([...document.querySelectorAll('body *')] as HTMLElement[]).filter((e) => e.getClientRects().length && e.childElementCount === 0);
      const texts = all.map((e) => (e.innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean);
      const out: Record<string, string> = {};
      for (const f of fields) {
        const i = texts.findIndex((t) => t.replace(/[:\s]+$/, '').toLowerCase() === f.toLowerCase() || t.toLowerCase().startsWith(f.toLowerCase() + ' :') || t.toLowerCase().startsWith(f.toLowerCase() + ':'));
        if (i < 0) continue;
        const own = texts[i].split(':').slice(1).join(':').trim();
        out[f] = own || (texts[i + 1] === ':' ? texts[i + 2] : texts[i + 1]) || '';
      }
      return { out, selectPlan: texts.some((t) => /^select plan$/i.test(t)) };
    }, FIELDS);
    await app.note(`plan view: ${JSON.stringify(read)}`);
    const subscribed = Object.keys(read.out).length > 0;
    if (subscribed) {
      for (const f of FIELDS) {
        expect(read.out[f] ?? '', `subscribed company: '${f}' shows a real value`).toMatch(/\S/);
        expect(read.out[f] ?? '', `'${f}' is not a placeholder`).not.toMatch(/^(-+|na|n\/a|null|undefined|0)$/i);
      }
      for (const f of ['Activation Date', 'Last Payment', 'Next Renewal']) expect(read.out[f] ?? '', `'${f}' shows a date`).toMatch(DATE);
    } else {
      expect(read.selectPlan, "new company: the 'Select Plan' step is shown instead").toBe(true);
    }
  });

  await test.step("4. Do not click 'Pay Now'", async () => {
    expect(page.context().pages().length, 'no payment page is opened (no new tab)').toBe(pages);
    expect(page.url(), 'no payment page is opened').not.toMatch(/pay|checkout/i);
    await app.press('Escape', { note: 'Leave without paying' });
    await app.sleep(1.5);
    await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true, note: "Don't Save (when asked)" });
  });

  await os.home(app);
});
