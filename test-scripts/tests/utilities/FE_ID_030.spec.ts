// FE_ID_030: Edit Terms & Conditions and bank details only; the change is saved and printed   (P2, Functional)
// Expected: Save is allowed even though no other form value changed (terms/bank changes are tracked separately); reopen
//           shows the new text; the print shows it.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer / Invoice Template)
// Company QA GST Chemist; custom design QA_ID_Terms_01 showing Terms and Bank blocks (made from a Full-Page card when
// missing). Bills print with it: Manage Invoice Layout > Sale > Bill = Invoice Template / QA_ID_Terms_01 (put back).
// Test data: Terms '1. QA goods once sold not returned'; Bank 'QA Bank A/c 000111' (+ a run stamp so a stale save cannot pass).
// TODO live: the Terms / Bank text areas are textarea[formcontrolname="terms"] / [formcontrolname="bank"] (code-KB form
// controls); the tab that holds them (Footer assumed).
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

const NAME = 'QA_ID_Terms_01';

test('Terms and bank only → Invoice Template → Sale Bill → pencil on QA_ID_Terms_01 → Terms 1. QA goods once sold not returned → Bank QA Bank A/c 000111 → Save allowed → reopen shows them → print a sale bill → both printed',
  { tag: ['@FE_ID_030', '@p2', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_030', createsData: true });
  const page = app.page;
  const stamp = String(Date.now()).slice(-5);
  const TERMS = `1. QA goods once sold not returned ${stamp}`;
  const BANK = `QA Bank A/c 000111 ${stamp}`;
  await id.enterCompany(app);
  try {
    await id.openSaleBillTemplates(app);
    await ids.ensureCustom(app, NAME, { from: /Full\s*-?\s*Page/i });

    // 1-2. Pencil; change only the Terms text and the Bank details
    await ids.editCustom(app, NAME);
    await ids.editorTab(app, '#footer');
    const terms = page.locator('ngb-modal-window [formcontrolname="terms"]').first();
    const bank = page.locator('ngb-modal-window [formcontrolname="bank"]').first();
    await terms.fill(TERMS);
    await bank.fill(BANK);
    await bank.press('Tab');
    await app.sleep(1);

    // 3. Save is allowed (no other value changed); reopen; print
    await expect(ids.saveButton(page), 'Save is allowed after a terms/bank-only change').toBeEnabled();
    await ids.saveButton(page).click();
    await app.waitText('Template Saved Successfully');
    await page.locator(ids.TITLE).waitFor({ state: 'hidden', timeout: 30000 });
    await ids.editCustom(app, NAME);
    await ids.editorTab(app, '#footer');
    await expect(terms, 'reopen shows the new terms').toHaveValue(TERMS);
    await expect(bank, 'reopen shows the new bank details').toHaveValue(BANK);
    await id.closeEditor(app);

    await id.useBillLayout(app, 'template', NAME);
    const p = await ids.billAndPreview(app, NAME);
    await app.screenshot('FE_ID_030_print');
    const flat = p.text.replace(/\s+/g, ' ');
    expect(flat, 'the print shows the terms').toContain(TERMS);
    expect(flat, 'the print shows the bank details').toContain(BANK);
  } finally {
    await id.putBackBillLayout(app);
  }
});
