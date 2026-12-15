// TC_SUP_017: Type 4 or more characters of a common word into Description (e.g. "gstr")
// Source YAML: test-cases/library/support.yaml (converted by backend/tools/yaml_to_spec.py; this spec is now the source, edit it here)
// Module: support   Priority: p2
// Tags: imported, positive, passed
// Preconditions:
//   - Source: ai-projects e2e/scenarios/support-helpdesk.md SH-17 (create-ticket.component.ts:298-337; create-ticket.component.html:92-103; en.json:694; global.ts:121; careportal_enriched_v5.csv#caa96906 ("May be this is useful for you!" pop-up))
//   - Class: a
// Expected:
//   - After about 300 ms, GET QuestionSearchMargBook/GetQuestionSugestion?keyword= is called. When results come back, the popover "May be this is useful for you!" lists links that open in a new tab, with the typed words in <mark>
// spec-hash: 21228004bde95066
import { test, expect } from '../../lib/fixtures';

test('Type 4 or more characters of a common word into Description (e.g. "gstr") → in QA GST Mobile Trade → After about 300 ms, GET QuestionSearchMargBook/GetQuestionSugestion?k…', { tag: ['@TC_SUP_017', '@p2', '@support'] }, async ({ app }) => {
  app.meta({ id: 'TC_SUP_017', verifiedOn: '2026-11-19', createsData: false });
  await app.useCompany('QA GST Mobile Trade');
  await app.press('Alt+H');
  await app.sleep(2);
  // Header: Help
  await app.click('xpath=//*[normalize-space(text())=\'Help\']/ancestor::a[1]');
  await app.waitText('Create support ticket');
  await app.sleep(1.5);
  // Raise ticket
  await app.clickText('Raise ticket', { exact: true });
  // Support ticket list
  await app.waitText('Create/F2');
  await app.sleep(2);
  // New ticket
  await app.clickText('Create/F2');
  await app.waitText('Create Ticket');
  await app.sleep(1);
  await app.watchRequests('GetQuestionSugestion');
  // Description
  await app.click('#Description', { insideModal: true });
  await app.press('g', { target: '#Description' });
  await app.press('s', { target: '#Description' });
  await app.press('t', { target: '#Description' });
  await app.press('r', { target: '#Description' });
  // Suggestion popover
  await app.waitText('May be this is useful for you!');
  // GET QuestionSearchMargBook/GetQuestionSugestion?keyword= called
  await app.assertRequests('GetQuestionSugestion >= 1');
  // Links open in a new tab, typed word in <mark>
  await app.assertVisible('xpath=//*[contains(@class,\'popover\')]//a[@target=\'_blank\'][.//mark[normalize-space()=\'GSTR\' or normalize-space()=\'gstr\']]');
  await app.screenshot('TC_SUP_017');
  // Close the ticket form without saving
  await app.press('Escape');
  await app.sleep(1);
  await app.press('Alt+H');
  await app.sleep(2);
});
