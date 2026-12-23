// TEMPORARY (18-Dec-2026): put back QA GST Chemist Sale Bill default = custom 'Chemist Billing'. Delete after use.
import { test, expect } from '../../lib/fixtures';
import * as id from '../../lib/invoiceDesign';
import * as tpl from '../../lib/invoiceTemplateSteps';

test('restore QA GST Chemist Sale Bill default = Chemist Billing', async ({ app }) => {
  const page = app.page;
  await id.enterCompany(app, tpl.COMPANY);
  await tpl.openTemplates(app, 'Sale Bill');
  const before = await tpl.defaultCard(page);
  await app.note(`default before = ${JSON.stringify(before)}; custom = ${JSON.stringify(await tpl.names(page, 'custom'))}`);
  if (!(before?.area === 'custom' && before.name === 'Chemist Billing')) {
    await tpl.setAsDefault(app, 'custom', 'Chemist Billing');
    await tpl.ctrlF5(app);
    await tpl.openTemplates(app, 'Sale Bill');
  }
  const after = await tpl.defaultCard(page);
  await app.note(`default after = ${JSON.stringify(after)}; custom = ${JSON.stringify(await tpl.names(page, 'custom'))}`);
  expect(after).toEqual({ area: 'custom', name: 'Chemist Billing' });
});
