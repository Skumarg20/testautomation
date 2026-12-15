// FE_IT_058: E-mail from the Sale Bill list attaches the bill in the default template even when the party has its own format   (P3, Edge)
// Expected: RECORD THE TEMPLATE USED (Conflict). Code picks the template with isdefault == 1, not the party format
//           (processout.list.component.ts:1616-1719); the Print window uses Ledger > Series > Default (MBC-12465).
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Template" (Verified in App: Conflict). Module: utilities (Invoice Template)
// Company QA GST Chemist; precondition e-mail set up; QA_Party_Fmt_<run> with own format 'Full-Page' (made here).
// NO MAIL IS SENT: every request whose URL contains 'mail' is captured and aborted. The template is identified by the
// option values of select#format read from the Print window (TODO live: that the mail request carries that id).
// Written without a live run (login busy, 14-Dec-2026). Steps: lib/invoiceTemplateSteps.ts
import { test, expect } from '../../lib/fixtures';
import type { Route } from '@playwright/test';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('List e-mail template (record) → QA_Party_Fmt with Full-Page → sale bill → Sale list → its bill → Email (captured, not sent) → template used recorded (default vs party format)',
  { tag: ['@FE_IT_058', '@p3', '@utilities', '@invoice-template'] }, async ({ app }) => {
  app.meta({ id: 'FE_IT_058', createsData: true });
  const page = app.page;
  const seen: { url: string; body: string }[] = [];
  const pattern = /mail/i;
  const handler = async (route: Route) => {
    seen.push({ url: route.request().url(), body: route.request().postData() ?? '' });
    await route.abort();
  };
  await id.enterCompany(app, tpl.COMPANY);
  const party = tpl.runName('QA_Party_Fmt');
  await tpl.setPartyFormat(app, party, 'Full-Page', true);
  await tpl.chemistBill(app, party);
  const ids: Record<string, string> = {};
  for (const o of await page.locator('ngb-modal-window select#format option').all()) ids[(await o.innerText()).trim()] = (await o.getAttribute('value')) ?? '';
  await tpl.leavePrint(app);
  await tpl.openTemplates(app, 'Sale Bill');
  const def = await tpl.defaultCard(page);
  await page.route(pattern, handler);
  try {
    // 1. Sale list > the bill > Email (do not send)
    const bill = await tpl.latestBill(app, party);
    await app.click(`xpath=(//div[@role="row"][.//div[@col-id="entryNo" and normalize-space()="${bill.no}"]])[1]//div[@col-id="entryNo"]`, { note: `Select bill ${bill.no}` });
    // TODO live: the Email control of the Sale Bill list (row menu or toolbar)
    await app.click('xpath=(//button[contains(normalize-space(.),"Email") or @title="Email" or @title="E-mail"])[1]', { note: 'Email' });
    await app.sleep(4);
    await app.click('xpath=(//ngb-modal-window)[last()]//button[contains(normalize-space(.),"Send")]', { insideModal: true, optional: true, note: 'Send (captured and aborted)' });
    await app.sleep(4);
    await app.screenshot('FE_IT_058');
    const all = seen.map((r) => `${r.url} ${r.body}`).join(' ');
    const used = Object.entries(ids).filter(([, v]) => v && all.includes(v)).map(([k]) => k);
    await app.note(`RESULT FE_IT_058: company default '${def?.name}', party format 'Full-Page'; template(s) in the mail request: [${used.join(', ') || 'not identified'}]; requests ${JSON.stringify(seen).slice(0, 600)}`);
    test.info().annotations.push({ type: 'conflict', description: `mail used [${used.join(', ')}] (default ${def?.name}, party Full-Page)` });
    expect(seen.length, 'precondition: e-mail is set up and a mail request is made').toBeGreaterThan(0);
  } finally {
    await page.unroute(pattern, handler);
    await page.keyboard.press('Escape').catch(() => undefined);
  }
});
