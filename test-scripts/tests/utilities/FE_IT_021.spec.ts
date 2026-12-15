// FE_IT_021: Margin change on the Thermal 3-Inch template is saved and used in print   (P2, Functional)
// Expected: margins kept after reopening and applied in the preview.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA Grocery (Thermal formats offered); top margin +10, left margin +5; name QA_IT_Th3_<run> (deleted at the end).
// Open bug jira MBC-17573 (thermal 3 inch changes and margins not saved): a failure is expected until it is fixed.
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

// TODO live: the margin boxes of the editor (setPrintSettings -> setMargin); found here by their label text
const marginBox = (side: string) => `xpath=(//ngb-modal-window//*[contains(translate(normalize-space(text()),"MARGIN","margin"),"${side.toLowerCase()}")]/following::input[1])[1]`;

test('Thermal 3-Inch margins are kept → QA Grocery → Invoice Template → Sale Bill → Thermal 3-Inch → Customise → top margin +10, left +5 → name QA_IT_Th3_<run> → Save → reopen: margins kept → sale bill → QA_IT_Th3_<run> → Preview uses them',
  { tag: ['@FE_IT_021', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_021', createsData: true });
  const page = app.page;
  const name = tpl.runName('QA_IT_Th3');
  await id.enterCompany(app, 'QA Grocery');
  try {
    // 1. Customise 'Thermal 3-Inch'
    await tpl.openTemplates(app, 'Sale Bill');
    if (!(await tpl.card(page, 'predef', 'Thermal 3-Inch').count())) await tpl.showMore(app);
    await tpl.customise(app, 'predef', 'Thermal 3-Inch');
    // 2. Top +10, left +5; name; Save
    const top = Number(await page.locator(marginBox('top margin')).inputValue() || 0) + 10;
    const left = Number(await page.locator(marginBox('left margin')).inputValue() || 0) + 5;
    await app.fill(marginBox('top margin'), top, { insideModal: true, note: `Top margin ${top}` });
    await app.fill(marginBox('left margin'), left, { insideModal: true, note: `Left margin ${left}` });
    await app.press('Tab');
    await tpl.saveAs(app, name);
    // 3. Reopen Customise; the margins
    await tpl.customise(app, 'custom', name);
    const topNow = Number(await page.locator(marginBox('top margin')).inputValue());
    const leftNow = Number(await page.locator(marginBox('left margin')).inputValue());
    await app.screenshot('FE_IT_021_reopen');
    expect.soft(topNow, 'top margin kept (MBC-17573)').toBe(top);
    expect.soft(leftNow, 'left margin kept (MBC-17573)').toBe(left);
    await id.closeEditor(app);
    // 4. Save a bill, choose the template, Preview
    await tpl.groceryBill(app, { qty: 1 });
    const label = (await id.printFormats(page)).find((o) => o.toLowerCase() === name.toLowerCase());
    expect(label, `${name} offered`).toBeTruthy();
    const text = await id.previewWith(app, label!);
    await app.screenshot('FE_IT_021_preview');
    // TODO live: how the margin shows in the thermal PDF (page box / text offset); here only a non-blank print is checked
    expect(text.replace(/\s+/g, '').length, 'the preview prints').toBeGreaterThan(20);
    await tpl.leavePrint(app);
  } finally {
    await tpl.dropCustom(page, 'Sale Bill', name);
  }
});
