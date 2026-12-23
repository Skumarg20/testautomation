// FE_OS_078: Share the outstanding statement by WhatsApp, Email and Google Drive   (P3, Functional)
// Expected: each share option opens without error (nothing is sent)
// Source: Downloads/TestCases (3).xlsx, sheet "Outstanding" (written 14-Dec-2026, NOT run: the login was in use). Module: accounting (Outstanding)
// Company QA GST Billing General; a NEW Bill-By-Bill debtor per run with one bill of 1,000. Each share window is opened and closed
// with Esc - nothing is sent (no message to a real number or mail box).
// TODO live: the share icons (titles 'WhatsApp' / 'Email' / 'Google Drive' assumed) and whether Drive asks for a Google sign-in.
// Data fix (as FE_OS_001, seen live 11-Dec-2026): QA_Item_Nil is not in the company and a rate above M.R.P. is refused, so the
// 0% item is QA_Item_Exempt at rate 50 and the value is made with the quantity (1,000 = 20 x 50). Steps: lib/outstandingSteps.ts + lib/outstandingReportSteps.ts
import { test, expect } from '../../lib/fixtures';
import * as os from '../../lib/outstandingSteps';
import * as rs from '../../lib/outstandingReportSteps';

test('Share options open without error → new debtor, bill 1,000 → Outstanding Receivable bill-wise → WhatsApp → window opens → Esc → Email → opens → Esc → Google Drive → opens → Esc → no error (nothing sent)',
  { tag: ['@FE_OS_078', '@p3', '@accounting', '@outstanding'] }, async ({ app }) => {
  app.meta({ id: 'FE_OS_078', createsData: true });
  await app.useCompany(os.COMPANY);
  const party = os.freshName('QA_Party_OS_078');
  await os.saleBill(app, party, 1000, { create: true });
  await rs.billWise(app, party);

  const toasts = os.watchToasts(app);
  for (const opt of ['WhatsApp', 'Email', 'Google Drive']) {
    const sel = `xpath=(//*[(contains(@title,"${opt}") or contains(@ngbtooltip,"${opt}") or contains(normalize-space(.),"${opt}")) and not(ancestor::ngb-modal-window)][not(*[contains(normalize-space(.),"${opt}")])])[1]`;
    // live 22-Dec-2026 (FE_OS_078-2): the options are behind the share icon of the report's toolbar (fail_step_80:
    // Excel, PDF, Print, share, menu) - open it first when the option is not on screen
    if (!(await app.page.locator(sel).first().isVisible().catch(() => false))) {
      const share = '[title*="Share" i], [ngbtooltip*="Share" i], [mattooltip*="Share" i], .fa-share-alt, .fa-share-nodes, img[src*="share" i], [class*="share" i]:not(body)';
      await app.click(`${share} >> visible=true >> nth=0`, { note: 'Share icon' });
      await app.sleep(2);
      await app.screenshot(`FE_OS_078_share_menu_${opt.replace(/\s+/g, '_')}`);
    }
    await app.click(sel, { note: `Share: ${opt}` });
    await app.sleep(3);
    const shown = await rs.modalText(app);
    await app.screenshot(`FE_OS_078_${opt.replace(/\s+/g, '_')}`);
    await app.note(`${opt}: ${shown.slice(0, 200) || '(no window text)'}`);
    expect(shown, `${opt}: no error`).not.toMatch(/error|bad request|failed/i);
    await app.press('Escape', { note: `Close ${opt} without sending` });
    await app.sleep(1.5);
  }
  expect(await toasts(), 'no error toast').not.toMatch(/error|bad request|failed/i);
  await rs.home(app);
});
