// FE_ID_037: Template Studio: bind a field with 'Select Data Field', change letter spacing and Reset Font size, save and print   (P2, Functional)
// Expected: Save shows the success message, the modal closes and the list refreshes; the print shows the bound field;
//           letter spacing applied; font sizes back to default after Reset.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer / Template Studio)
// Company QA GST Chemist. Precondition: a Sale Bill design that opens in Template Studio (title 'Template Studio'; the
// pencil of the predefined cards opened 'Template Studio' live on 11-Dec-2026, FE_ID_016). Saved as QA_ID_Studio_01 (a
// copy of an earlier run is deleted first). Bills print with it: Manage Invoice Layout > Sale > Bill = Invoice
// Template / QA_ID_Studio_01 (put back). The bound party field: the party's name (QA_Party_Debtor) must print.
// TODO live: the 'Select Data Field' picker (a field's source button, its search box and rows), the Letter Spacing box
// (formcontrolname LetterSpacingControl) + 'Apply', 'Reset Font size'; which field to re-bind (the first text field).
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

const NAME = 'QA_ID_Studio_01';

test('Template Studio → Invoice Template → Sale Bill → pencil on a studio design → Select Data Field → search party → pick a party field → Letter Spacing 2 → Apply → Reset Font size → name QA_ID_Studio_01 → Save → success, modal closes, list refreshed → print a sale bill → party field printed, spacing applied, default font sizes',
  { tag: ['@FE_ID_037', '@p2', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_037', createsData: true });
  const page = app.page;
  await id.enterCompany(app);
  try {
    await id.openSaleBillTemplates(app);
    await id.deleteCustomCards(app, NAME);

    // 1. Pencil on the studio design
    await ids.editPredefined(app);
    await expect(page.locator('ngb-modal-window').getByText('Template Studio').first(), 'the design opens in Template Studio').toBeVisible();

    // 2. Select Data Field: search and pick a party field
    await page.locator('ngb-modal-window').getByText('Select Data Field', { exact: false }).first().click();
    await app.sleep(1.5);
    const search = page.locator('ngb-modal-window input[placeholder*="Search" i]').last();
    await search.fill('Party');
    await app.sleep(1.5);
    const field = page.locator('ngb-modal-window').last().locator('li, .list-group-item, [role="option"], tr').filter({ hasText: /party/i }).first();
    const fieldName = (await field.innerText()).trim();
    await field.click();
    await app.sleep(1.5);
    await app.note(`Bound field: ${fieldName}`);

    // 3. Letter Spacing = 2 > Apply; then Reset Font size
    const ls = page.locator('ngb-modal-window [formcontrolname="LetterSpacingControl"]').first();
    await ls.fill('2');
    await page.locator('ngb-modal-window').getByRole('button', { name: /^Apply$/ }).first().click();
    await app.sleep(1.5);
    const spacing = await page.locator('ngb-modal-window .item-table, ngb-modal-window .inner-table').first().evaluate((e) => getComputedStyle(e).letterSpacing).catch(() => '');
    await app.note(`Letter spacing in the editor after Apply: ${spacing}`);
    expect(spacing, 'letter spacing 2 applied').toMatch(/^2(\.0+)?px$/);
    await page.locator('ngb-modal-window').getByText('Reset Font size', { exact: false }).first().click();
    await app.sleep(1.5);
    // TODO live: 'default' font size of the studio (the size each font box shows after Reset) - recorded, then compared after save
    const fontsAfterReset = await page.locator('ngb-modal-window select[name="fontSize"], ngb-modal-window [formcontrolname="fontSize"]').evaluateAll((es) => es.map((e) => (e as HTMLSelectElement).value));
    await app.note(`Font sizes after Reset: [${fontsAfterReset.join(', ')}]`);

    // 4. Name; Save -> success, modal closes, list refreshes
    await ids.saveAndClose(app, NAME);
    expect(await id.customNames(page), 'the list shows the new design').toContain(NAME);
    await ids.editCustom(app, NAME);
    const fontsSaved = await page.locator('ngb-modal-window select[name="fontSize"], ngb-modal-window [formcontrolname="fontSize"]').evaluateAll((es) => es.map((e) => (e as HTMLSelectElement).value));
    expect(fontsSaved, 'font sizes saved at their default (after Reset)').toEqual(fontsAfterReset);
    await id.closeEditor(app);

    // print a sale bill with it > Preview: the bound party field prints
    await id.useBillLayout(app, 'template', NAME);
    const p = await ids.billAndPreview(app, NAME);
    await app.screenshot('FE_ID_037_print');
    expect(p.text, 'the print shows the bound party field').toContain(ids.PARTY);
  } finally {
    await id.putBackBillLayout(app);
  }
});
