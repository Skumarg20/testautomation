// FE_ID_022: Design name with special characters and maximum-like length   (P3, Edge)
// Expected: the client checks only that the name is not empty, so the save is sent; the stored name should display
//           exactly as typed. Length limit is not in the KB - record any server error or truncation.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer / Invoice Template)
// Company QA GST Chemist; a custom design is made from the first predefined card for each name (fresh per run), then
// deleted. Test data: QA_ID_Spl_&'"<>/%_ ; then QA_ID_Spl_ + 120 x 'x'.
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

const SPECIAL = `QA_ID_Spl_&'"<>/%_`;
const LONG = `QA_ID_Spl_${'x'.repeat(120)}`;

test('Special-character and long design names → Invoice Template → Sale Bill → pencil → change a setting → name QA_ID_Spl_&\'"<>/%_ → Save → card shows the name exactly → reopen → same → repeat with 120 x x → result recorded',
  { tag: ['@FE_ID_022', '@p3', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_022', createsData: true });
  const page = app.page;
  await id.enterCompany(app);
  await id.openSaleBillTemplates(app);

  for (const name of [SPECIAL, LONG]) {
    // set-up: a card of an earlier run with this name is deleted
    await id.deleteCustomCards(app, name).catch(() => 0);
    // 1-2. pencil on a design; change a setting; the name; Save (the save is sent)
    let sent = false;
    const onReq = (r: import('@playwright/test').Request) => { if (/SaveUpdateprint/i.test(r.url())) sent = true; };
    page.on('request', onReq);
    await ids.editPredefined(app);
    await ids.setTitle(app, 'QA Spl');
    const since = await ids.now(app);
    await id.saveTemplateAs(app, name);
    await app.sleep(6);
    page.off('request', onReq);
    const said = await ids.messagesSince(app, since);
    await app.note(`Name of ${name.length} chars: save sent ${sent}; app said "${said || '(nothing)'}"`);
    expect(sent, 'the client sends the save (only an empty name is refused)').toBe(true);

    // 3. Card name; reopen
    if (await page.locator(ids.TITLE).isVisible().catch(() => false)) {
      await app.screenshot(`FE_ID_022_not_saved_${name.length}`);
      await id.closeEditor(app);
      throw new Error(`The design with the ${name.length}-character name was not saved: "${said}" (record: server error / limit)`);
    }
    await app.sleep(3);
    const names = await id.customNames(page);
    const shown = names.find((n) => n.startsWith('QA_ID_Spl_')) ?? '';
    await app.note(`Card name shown: "${shown}" (${shown.length} chars, typed ${name.length})`);
    await app.screenshot(`FE_ID_022_${name.length}`);
    expect(shown, 'the stored name displays exactly as typed (truncation is recorded above)').toBe(name);
    await ids.editCustom(app, name);
    await expect(page.locator(ids.NAME_BOX), 'reopened design keeps the name').toHaveValue(name);
    await id.closeEditor(app);
    // clean-up
    await ids.trashCard(app, name, 'Yes');
  }
});
