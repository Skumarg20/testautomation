// FE_CR_043: Round off Required in Sale saved as Upper rounds a new sale bill up to the next rupee   (P2)
// Expected: Upper: 100.40 -> 101.00 with a Round Off row of +0.60 (Auto would give 100.00).
// Review: Not Proper -> reviewer's steps (column Q) used.
// Source: D:\control room 2.xlsx (Sheet1). Run on login 2 (QA Computer Hardware). Test data: item QA_CR_RND (Rate A
//   100.40) and party QA_Party_Debtor are created when missing; the bill line is qty 1 at rate 100.40 (no tax in this
//   unregistered company), Esc without saving.
import { test, expect } from '../../lib/fixtures';
import * as s from '../../lib/crSheet2Steps';
import * as ui from '../../lib/crUi';

test('Round off Upper → QA Computer Hardware → Round off Auto → Upper → Save → OK → new Sale Bill QA_CR_RND x1 @100.40 → net 101.00, Round Off +0.60 → Esc → restore Auto', { tag: ['@FE_CR_043', '@p2', '@control_room'] }, async ({ app }) => {
  test.setTimeout(1_500_000);
  app.meta({ id: 'FE_CR_043', createsData: true });
  await app.useCompany('QA Computer Hardware');
  const td = await import('../../lib/testData');
  await td.ensureItem(app, 'QA_CR_RND', 'Others', { mrp: 500, rateA: 100.4 });
  await s.ensure(app, 'select#ddl5097', 'Auto');
  await s.open(app);
  await s.set(app, 'select#ddl5097', 'Upper');
  await ui.escSave(app, 'FE_CR_043_refresh');
  await s.home(app);
  await app.press('Alt+n', { note: 'New Sale Bill (Alt+N)' });
  await app.waitText('Party Name');
  await app.sleep(3);
  await s.openPartyList(app);
  await s.pickOrCreateParty(app, 'QA_Party_Debtor');
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Select Item"]]//*[normalize-space()="×"]', { optional: true, insideModal: true });
  await s.itemLine(app, 'QA_CR_RND', 1);
  // rate 100.40 on line 1 (the item's Rate A; typed again so the total is x.40 whatever the rate column shows)
  if (await app.page.locator('#txt-salePurchaseRate-0:visible').count() === 0) {
    await app.click('xpath=(//div[@row-index="0"]//div[@col-id="salePurchaseRate"])[1]', { optional: true, note: 'Rate cell of line 1' });
    await app.sleep(1);
  }
  await app.press('Control+a', { target: '#txt-salePurchaseRate-0', optional: true });
  await app.fill('#txt-salePurchaseRate-0', '100.40', { optional: true, note: 'Rate 100.40' });
  await app.press('Enter', { target: '#txt-salePurchaseRate-0', optional: true });
  await app.sleep(2);
  // live 22-Dec-2026 the focus then sat in Disc 1.% and the line was not finished (Invoice Value 100.400, no Round Off
  // row): Enter through the rest of the line so the bill totals it, as a user finishing the line does
  for (let i = 0; i < 3; i++) {
    const ed = app.page.locator('div[row-index="0"] input:focus, div[row-index="0"] input:visible').first();
    if (!(await ed.count())) break;
    await app.press('Enter', { note: 'Enter: finish line 1' });
    await app.sleep(1.5);
  }
  await app.click('xpath=//ngb-modal-window[.//*[normalize-space()="Select Item"]]//*[normalize-space()="×"]', { optional: true, insideModal: true, note: 'close the Select Item list of the next line (when it opens)' });
  await app.sleep(2);
  const value = ((await app.page.locator('div.bill-value-text').first().innerText().catch(() => '')) || '').replace(/,/g, '').trim();
  const body = ((await app.page.locator('body').innerText().catch(() => '')) || '').replace(/,/g, '');
  const ro = /Round\s*Off[^\d+-]*([+-]?\s*\d+\.\d+)/i.exec(body)?.[1]?.replace(/\s/g, '') ?? '';
  await app.note(`Invoice Value ${JSON.stringify(value)}; Round Off ${JSON.stringify(ro)}`);
  await app.screenshot('FE_CR_043_bill');
  await s.home(app);
  await s.restoreUi(app, [['select#ddl5097', 'Auto']]);
  expect(value, 'Upper: net total 101.00').toContain('101.00');
  expect(ro.replace('+', ''), 'Round Off row +0.60').toBe('0.60');
});
