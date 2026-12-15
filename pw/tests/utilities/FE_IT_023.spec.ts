// FE_IT_023: Terms & Conditions edited in Print Setting print on the bill   (P2, Functional)
// Expected: the preview footer shows 'QA_Terms: goods once sold'.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Not run). Module: utilities (Invoice Template)
// Company QA GST Chemist; the DEFAULT Sale Bill template is customised (as the case says). Tenant-wide change: its old
// Terms text is put back in `finally` (a predefined default is saved as the copy QA_IT_Terms_<run> and deleted instead).
// Code: design-one.component.ts addTermsCondition (form control 'terms', a text area).
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

const TERMS = 'QA_Terms: goods once sold';
// TODO live: the Terms & Conditions text area (form control 'terms') and the tab it is on (footer)
const TERMS_BOX = 'ngb-modal-window textarea[formcontrolname="terms"], ngb-modal-window [name="terms"]';

async function setTerms(app: import('../../lib/app').App, text: string): Promise<string> {
  const page = app.page;
  await page.locator('ngb-modal-window a[href="#footer"]').click().catch(() => undefined);
  await app.sleep(1);
  const box = page.locator(TERMS_BOX).first();
  const old = await box.inputValue();
  await box.fill(text);
  await box.press('Tab');
  await app.sleep(1);
  return old;
}

test('Terms & Conditions print on the bill → Invoice Template → Sale Bill → default template → Customise → Terms & Conditions QA_Terms: goods once sold → Save → sale bill → Preview with it → footer shows the terms → old terms put back',
  { tag: ['@FE_IT_023', '@p2', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_023', createsData: true });
  const page = app.page;
  await id.enterCompany(app, tpl.COMPANY);
  await tpl.openTemplates(app, 'Sale Bill');
  const def = await tpl.defaultCard(page);
  expect(def, 'a Sale Bill default is marked').not.toBeNull();
  const name = def!.area === 'custom' ? def!.name : tpl.runName('QA_IT_Terms');
  let oldTerms: string | null = null;
  try {
    // 1. Customise the default > Terms & Conditions > text > Save
    await tpl.customise(app, def!.area, def!.name);
    oldTerms = await setTerms(app, TERMS);
    await app.note(`Old terms of '${def!.name}': ${JSON.stringify(oldTerms)}`);
    await tpl.saveAs(app, name);
    // 2. Save a bill; Preview with that template
    await tpl.chemistBill(app, tpl.PARTY);
    const label = (await id.printFormats(page)).find((o) => o.toLowerCase() === name.toLowerCase());
    expect(label, `${name} offered`).toBeTruthy();
    const text = await id.previewWith(app, label!);
    await app.screenshot('FE_IT_023_preview');
    expect(tpl.flat(text), 'the footer shows the terms').toContain(TERMS);
    await tpl.leavePrint(app);
  } finally {
    if (def!.area === 'custom' && oldTerms !== null) {
      try {
        await tpl.openTemplates(app, 'Sale Bill');
        await tpl.customise(app, 'custom', name);
        await setTerms(app, oldTerms);
        await tpl.saveAs(app, name);
        console.log(`  [put back] terms of '${name}' restored`);
      } catch (e) {
        console.log(`  [put back] FAILED: set the Terms & Conditions of '${name}' back to ${JSON.stringify(oldTerms)} by hand. ${String(e).slice(0, 160)}`);
      }
    } else if (def!.area === 'predef') {
      await tpl.dropCustom(page, 'Sale Bill', name);
    }
  }
});
