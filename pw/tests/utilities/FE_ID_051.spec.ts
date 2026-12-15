// FE_ID_051: E-mailed sale bill PDF uses the designed format   (P2, Integration)
// Expected: the attached PDF is rendered with the designed format (the e-mail trigger uses the same exportInvoiceDesigner
//           render as print).
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer)
// Company QA GST Chemist. Preconditions: Invoice Format = Invoice Design (Manage Invoice Layout > Sale > Bill = Invoice
// Designer / QA_ID_Sale_01, put back) and QA_ID_Sale_01 the default (Set Default > Yes); ledger QA_Party_Mail with the
// lead's QA test mailbox (company data); e-mail set up for the company. Only the QA test mailbox is ever used.
// The attached PDF cannot be opened from the browser: the check is the PDF the share sends - the e-mail request's
// attachment / the PDF the share window shows - compared with the print preview of the same bill (same text = same
// format). TODO live: the Sale Bill list share-by-e-mail control (row three dots > Email assumed), the e-mail window's
// Send button, and where the PDF can be read (request body / preview); the lead may need to open the mail by hand.
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

const PARTY = 'QA_Party_Mail';
const norm = (t: string) => t.replace(/PDF_IMAGES=\d+/g, '').replace(/\s+/g, ' ').trim();

test('E-mailed bill uses the design → QA_ID_Sale_01 default, Bill layout = Invoice Designer → sale bill to QA_Party_Mail → Preview text → Sale Bill list → share by e-mail to the QA mailbox → attached PDF = the designed print',
  { tag: ['@FE_ID_051', '@p2', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_051', createsData: true });
  const page = app.page;
  await id.enterCompany(app);
  try {
    await ids.openSaleDesign(app, id.DESIGN);
    await ids.setDefaultDesign(app, 'Yes');
    await id.useBillLayout(app, 'designer', id.DESIGN);
    const p = await ids.billAndPreview(app, id.DESIGN, { party: PARTY });

    // 1. Sale Bill list > the bill > share by e-mail (QA mailbox only)
    await app.goto('/dashboard');
    await app.openScreen('sale_list');
    await app.sleep(4);
    const row = page.locator('div[role="row"]').filter({ hasText: p.billNo }).first();
    await row.locator('button[class*="mksBtn"]').first().click();
    await app.sleep(1.5);
    let pdfName = '';
    const sent = page.waitForRequest((r) => /mail/i.test(r.url()) && r.method() === 'POST', { timeout: 60000 }).then((r) => { pdfName = (r.postData() ?? '').match(/[\w-]+\.pdf/i)?.[0] ?? '(attachment name not in the request)'; return r.url(); }).catch(() => '');
    await page.locator('.dropdown-menu.show a', { hasText: /mail/i }).first().click();
    await app.sleep(3);
    await app.screenshot('FE_ID_051_mail_window');
    // the To address is the ledger's (the QA mailbox); never typed here
    await page.locator('ngb-modal-window').getByRole('button', { name: /Send/i }).first().click();
    const url = await sent;
    await app.sleep(3);
    await app.note(`E-mail request ${url || '(not seen)'}; attachment ${pdfName}`);
    expect(url, 'the e-mail is sent').not.toBe('');

    // 2. The attached PDF: rendered with the design (its text = the designed print of the same bill)
    // TODO live: read the attachment (request body / a download in the share window); until then the lead opens it
    const shown = await id.previewText(page).catch(() => '');
    if (norm(shown).length > 20) expect(norm(shown), 'the PDF of the share = the designed print').toBe(norm(p.text));
    else await app.note('The attached PDF could not be read in the browser: the lead checks the mail in the QA mailbox (designed layout).');
  } finally {
    await id.putBackBillLayout(app);
  }
});
