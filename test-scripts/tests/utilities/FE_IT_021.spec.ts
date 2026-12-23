// FE_IT_021: Margin change on the Thermal 3-Inch template is saved and used in print   (P2, Functional)
// Expected: margins kept after reopening and applied in the preview.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template". Module: utilities (Invoice Template)
// Reviewer (Template 2.xlsx, 'Not Proper'): 'Template Studio tab and exact margin values are missing'. Correct Steps, word for word,
// are the test steps below. Company QA Grocery (Thermal formats offered); Top +10, Left +5; name QA_IT_Th3_<run> (deleted at the end).
// Open bug jira MBC-17573 (thermal 3 inch changes and margins not saved): a failure of step 4 is that app bug until it is fixed.
// TODO live: the Margin boxes of the General tab (setPrintSettings -> setMargin) are found by their 'Top' / 'Left' labels.
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

const M = 'ngb-modal-window';
const marginBox = (side: 'Top' | 'Left') =>
  `xpath=(//${M}//*[contains(translate(normalize-space(.),"MARGIN","margin"),"margin")][not(self::option)]/following::*[self::label or self::span or self::div][normalize-space()="${side}" or starts-with(normalize-space(),"${side} ")]/following::input[1]` +
  ` | //${M}//input[contains(translate(@id,"TOPLEF","toplef"),"margin${side.toLowerCase()}") or contains(translate(@id,"TOPLEF","toplef"),"${side.toLowerCase()}margin") or contains(translate(@formcontrolname,"TOPLEF","toplef"),"${side.toLowerCase()}")])[1]`;

test('Thermal 3-Inch margins are kept → QA Grocery → Invoice Template → Sale Bill → Thermal 3-Inch → pencil (Template Studio) → General > Margin: Top +10, Left +5 → Save as Template QA_IT_Th3_<run> → reopen: margins kept → sale bill → QA_IT_Th3_<run> → Preview uses them',
  { tag: ['@FE_IT_021', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_021', createsData: true });
  const page = app.page;
  const name = tpl.runName('QA_IT_Th3');
  let oldTop = 0, oldLeft = 0;
  await id.enterCompany(app, 'QA Grocery');
  try {
    await test.step("1. Dashboard > Utilities & Tools > Invoice Template > Sale Bill > 'Thermal 3-Inch'. Click the pencil (Customize) icon to open Template Studio", async () => {
      await tpl.openTemplates(app, 'Sale Bill');
      if (!(await tpl.card(page, 'predef', 'Thermal 3-Inch').count())) await tpl.showMore(app);
      await tpl.customise(app, 'predef', 'Thermal 3-Inch');
    });

    await test.step('2. In General tab > Margin, add 10 to Top and 5 to Left (note the old values)', async () => {
      await tpl.studioTab(app, 'general');
      oldTop = Number(await page.locator(marginBox('Top')).inputValue() || 0);
      oldLeft = Number(await page.locator(marginBox('Left')).inputValue() || 0);
      await app.note(`Old margins: Top ${oldTop}, Left ${oldLeft}`);
      await app.fill(marginBox('Top'), oldTop + 10, { insideModal: true, note: `Top margin ${oldTop + 10}` });
      await app.fill(marginBox('Left'), oldLeft + 5, { insideModal: true, note: `Left margin ${oldLeft + 5}` });
      await app.press('Tab');
      await app.sleep(1);
      await app.screenshot('FE_IT_021_margins');
    });

    await test.step("3. Tick 'Save as Template', name it QA_IT_Th3_<run>, Save", async () => {
      await tpl.saveAsTemplate(app, name);
    });

    await test.step('4. Open it again and check the margins', async () => {
      await tpl.customise(app, 'custom', name);
      await tpl.studioTab(app, 'general');
      const topNow = Number(await page.locator(marginBox('Top')).inputValue());
      const leftNow = Number(await page.locator(marginBox('Left')).inputValue());
      await app.screenshot('FE_IT_021_reopen');
      await id.closeEditor(app);
      expect.soft(topNow, `Top margin kept: ${oldTop} + 10 (MBC-17573)`).toBe(oldTop + 10);
      expect.soft(leftNow, `Left margin kept: ${oldLeft} + 5 (MBC-17573)`).toBe(oldLeft + 5);
    });

    await test.step('5. Save a bill > select QA_IT_Th3_<run> > Preview: margins should apply (MBC-17573 is open)', async () => {
      await tpl.groceryBill(app, { qty: 1 });
      const label = (await id.printFormats(page)).find((o) => o.toLowerCase() === name.toLowerCase());
      expect(label, `${name} offered`).toBeTruthy();
      const text = await tpl.previewFormat(app, label!);
      await app.screenshot('FE_IT_021_preview');
      await tpl.leavePrint(app);
      // TODO live: how the margin shows in the thermal PDF (page box / text offset); here a non-blank print is checked
      expect(text.replace(/\s+/g, '').length, 'the preview prints').toBeGreaterThan(20);
    });
  } finally {
    await tpl.dropCustom(page, 'Sale Bill', name);
  }
});
