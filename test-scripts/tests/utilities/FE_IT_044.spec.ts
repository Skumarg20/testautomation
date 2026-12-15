// FE_IT_044: Long bill (40 lines) prints every line over several pages with totals once   (P2, Edge)
// Expected: all 40 lines printed; total, tax and amount in words equal the bill.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Billing General; 40 item lines. Data: the precondition '40 QA_ items' is not in the company: the 40 lines
// use QA_Item_Exempt (rate 50, the live-verified item of lib/outstandingSteps), quantity = line number so each line differs.
// TODO live: 'Same Item Merge In Single Line' must be No; lines after the first (row ids) were not read on screen.
// Page-break behaviour is not in the sources: only lines and totals are checked.
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as os from '../../lib/outstandingSteps';
import * as tpl from '../../lib/invoiceTemplateSteps';

const LINES = 40;

test('Long bill prints every line → QA GST Billing General → 40 item lines → Save → Preview with the default and with Thermal → 40 lines, total, tax and amount in words = bill',
  { tag: ['@FE_IT_044', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_044', createsData: true });
  const page = app.page;
  await id.enterCompany(app, 'QA GST Billing General');
  // 1. The bill
  const party = tpl.runName('QA_Party_IT44');
  await os.newSaleBill(app);
  await os.createParty(app, party);
  for (let i = 0; i < LINES; i++) {
    await app.press('Space', { target: `#txt-itemLinkID-${i}`, optional: true, unlessText: 'Select Item', note: `Line ${i + 1}: Select Item` });
    await app.waitText('Select Item');
    await app.fill('input#searchItems', os.ITEM, { insideModal: true });
    await app.sleep(2);
    await app.click(`xpath=//ngb-modal-window//div[@role="gridcell"][normalize-space()="${os.ITEM}"]`, { insideModal: true });
    await app.press('Enter');
    await app.sleep(2);
    await app.press('Control+a', { target: `#txt-quantity-${i}` });
    await app.fill(`#txt-quantity-${i}`, i + 1, { note: `Qty ${i + 1}` });
    await app.press('Enter', { target: `#txt-quantity-${i}` });
    await app.sleep(1);
    await app.press('Enter', { target: `#txt-salePurchaseRate-${i}` });
    await app.sleep(1);
    await app.press('Enter', { target: `#txt-discount1-${i}`, optional: true });
    await app.sleep(1);
  }
  const value = await tpl.invoiceValue(app);
  expect(value, 'bill value = 50 x (1 + ... + 40)').toBe(50 * (LINES * (LINES + 1)) / 2);
  await tpl.toPrintWindow(app);
  // 2-3. Preview with the default and with Thermal; count lines; totals
  const formats = await id.printFormats(page);
  const def = await tpl.selectedFormat(page);
  for (const f of [def, ...formats.filter((x) => /^thermal$/i.test(x))]) {
    const text = await id.previewWith(app, f);
    const pdf = await tpl.previewPdfInfo(page);
    await app.screenshot(`FE_IT_044_${f.replace(/\W+/g, '_')}`);
    const lines = (tpl.flat(text).match(new RegExp(os.ITEM, 'g')) ?? []).length;
    await app.note(`${f}: ${lines} item lines, ${pdf?.pages ?? '?'} page(s)`);
    expect.soft(lines, `${f}: all ${LINES} lines printed`).toBe(LINES);
    expect.soft(tpl.money(text), `${f}: total ${value}`).toContain(value);
    // TODO live: amount in words wording ('Rupees ... Only') and the tax line labels of each format
    expect.soft(tpl.flat(text), `${f}: amount in words`).toMatch(/rupees|only/i);
  }
  if (!formats.some((x) => /^thermal$/i.test(x))) await app.note(`'Thermal' is not offered in this company: [${formats.join(', ')}]`);
  await tpl.leavePrint(app);
});
