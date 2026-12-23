// TC_GRBI_224: Control Room Counter Sale tab shows its nine counter sale options   (P3; QA Billing General)
// Source: test-cases/trades/trade_grocery_billing.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Company: QA Billing General - its QA baseline of 'Counter Sale' is Yes (backend/knowledge/control_room.yaml select#ddl4103:
// billing_general Yes, grocery No), so the precondition holds without changing anything; it is read in step 1.
// Screens / selectors: lib/crUi.openControlRoom (Settings gear > Dashboard Setting > Control Room > Configure); the left tabs
// of the Control Room end with 'Counter Sale' (crUi live note, 14-Dec-2026). Esc with nothing changed leaves without an alert.
// QUESTION: the nine labels come from the form field names of countersale.controlroomsetting.ts (sheet ref: 'screen text may
// differ'); the sheet's wording is asserted (case-insensitive, spaces / punctuation ignored).
// Test data: none (read-only).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as crUi from '../../lib/crUi';

const CO = 'QA Billing General';
const OPTIONS = [
  'Default Billing Rate for Counter Sale',
  'Default billing rate for store',
  'Indicate if billing rate is zero',
  'Ask Party/Cash on Bill Conversion from Counter Sale',
  'Indicate if stock minimum level',
  'Show party status on transaction',
  'Negative stock allowed',
  'Rate from master/batch date',
  'Update changed rate',
];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

test('Control Room Counter Sale tab shows its nine counter sale options',
  { tag: ['@TC_GRBI_224', '@p3', '@masters', '@counter-sale'] }, async ({ app }) => {
  app.meta({ id: 'TC_GRBI_224', createsData: false });
  let text = '';

  await test.step('1. Open Settings > Control Room > Configure', async () => {
    await app.useCompany(CO);
    await app.assertSetting('Counter Sale = Yes', { note: 'precondition: Counter Sale = Yes (QA baseline of this company)' });
    await crUi.openControlRoom(app);
  });

  await test.step('2. Open the Counter Sale tab', async () => {
    await app.click('xpath=(//*[self::a or self::li or self::button or self::div or self::span][normalize-space()="Counter Sale"][not(ancestor::select)])[1]', { note: 'Counter Sale tab' });
    await app.sleep(2.5);
  });

  await test.step('3. Read every option label', async () => {
    if (!app.failed) text = await app.page.locator('body').innerText().catch(() => '');
    await app.screenshot('TC_GRBI_224');
    const have = norm(text);
    const missing = OPTIONS.filter((o) => !have.includes(norm(o)));
    await app.note(`Counter Sale options missing: ${missing.join(' | ') || '(none)'}`);
    expect(missing, 'the Counter Sale tab shows all nine counter sale options').toEqual([]);
    await app.press('Escape', { note: 'Leave the Control Room (nothing changed)' });
    await app.click(crUi.DONT_SAVE_BTN, { optional: true, insideModal: true, note: "Don't Save (if asked)" });
    await app.sleep(2);
    await os.home(app);
  });
});
