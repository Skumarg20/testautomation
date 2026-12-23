// FE_ID_033: Thumbnail click opens a read-only 'Template Review' preview   (P3, Functional)
// Expected: a modal titled 'Template Review' shows the rendered design full width with no settings panel and no Save.
// Source: Downloads/TestCases (3).xlsx, sheet "Invoice Designer". Module: utilities (Invoice Designer / Invoice Template)
// Company QA GST Chemist; a custom design (QA_ID_Name_01, made when missing) and a predefined design (first card).
// No settings panel = no Title Text box (input[name="myTitle"]) and no editor tabs; no Save = no '.save-temp' button.
// TODO live: the thumbnail element of a card (img / .card-body inside '.card.print-thumb'); 'full width' is the modal
// class max-w98per (code-KB previewDesign).
import { test, expect } from '../../lib/fixtures';
import type { Locator } from '@playwright/test';
import * as id from '../../lib/invoiceDesign';
import * as ids from '../../lib/invoiceDesignSteps';

test('Thumbnail preview → Invoice Template → Sale Bill → click a custom thumbnail → Template Review, full width, no settings, no Save → close → click a predefined thumbnail → same',
  { tag: ['@FE_ID_033', '@p3', '@utilities', '@invoice-design'] }, async ({ app }) => {
  app.meta({ id: 'FE_ID_033', createsData: false });
  const page = app.page;
  await id.enterCompany(app);
  await id.openSaleBillTemplates(app);
  await ids.ensureCustom(app, 'QA_ID_Name_01');

  const review = async (card: Locator, what: string) => {
    await card.locator('img, .card-body').first().click();
    await app.waitText('Template Review');
    const modal = page.locator('ngb-modal-window').last();
    await app.screenshot(`FE_ID_033_${what}`);
    expect(await modal.getAttribute('class'), `${what}: full width (max-w98per)`).toMatch(/max-w98per/);
    await expect(modal.locator('input[name="myTitle"]'), `${what}: no settings panel`).toHaveCount(0);
    await expect(modal.locator('.save-temp button'), `${what}: no Save`).toHaveCount(0);
    expect((await modal.innerText()).replace(/\s+/g, '').length, `${what}: the rendered design is shown`).toBeGreaterThan(50);
    await modal.locator('button.close').first().click();
    await app.sleep(1.5);
  };

  // 2. A custom design's thumbnail
  await review(id.customCard(page, 'QA_ID_Name_01').first(), 'custom');
  // 3. A predefined design's thumbnail
  await review(page.locator(id.PREDEF_AREA).locator('.card.print-thumb').first(), 'predefined');
});
