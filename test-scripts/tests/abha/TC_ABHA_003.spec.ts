// TC_ABHA_003: Pharma distributor (bustype 13) or retail/grocery company   (P2)
// Source: test-cases/library/abha.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Companies: QA Pharma Distribution (business type 13) and QA Grocery (backend/framework/qa_company.py TRADES).
// Field 4426 does not matter here (sheet), so it is not read.
// Menu: 'Digital' / 'ABHA' are found by their text, as tests/utilities/TC_COTH_105 does (menu ids 92385071021 /
// 92385071029 are not in the page as ids that are known). Digital may be hidden when it has no other child (sheet).
// Test data: none (the bills are opened and closed unsaved). Every POST whose URL says 'save' is recorded.
// Destructive: no.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { Page } from '@playwright/test';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as id from '../../lib/invoiceDesign';

const PHARMA = 'QA Pharma Distribution';
const GROCERY = 'QA Grocery';
const ABHA_BTN = 'xpath=//*[starts-with(@id,"btnAbha")]';
const DIGITAL = 'xpath=//*[self::a or self::span or self::li or self::div][normalize-space(text())="Digital"] >> visible=true';
const ABHA_MENU = 'xpath=//*[self::a or self::span or self::li or self::div][normalize-space(text())="ABHA" or normalize-space(text())="Abha"] >> visible=true';

function watchSaves(page: Page): string[] {
  const saves: string[] = [];
  page.on('request', (r) => {
    const url = r.url();
    if (r.method() === 'POST' && /save/i.test(url) && !/temp|hold|autosave/i.test(url)) saves.push(url.split('?')[0]);
  });
  return saves;
}

async function newBill(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('sale_bill', { note: 'Sale > Bill > Create (F2)' });
  await app.click('xpath=//input[contains(@class,"mydate")]', { note: 'Bill Date (closes Set Transaction Preferences)' });
  await app.press('Escape', { optional: true, ifText: 'Select Party', note: 'Close Select Party' });
  await app.sleep(3);
}

/** Steps 2-5 in one company: Digital menu, new sale bill, its buttons, Esc. */
async function noAbhaIn(app: App, co: string): Promise<void> {
  const page = app.page;
  await test.step(`2. Open the left menu and expand Digital (if shown): look for an "ABHA" child  [${co}]`, async () => {
    await os.home(app);
    await app.reload({ note: 'F5: the menu is built for this company' });
    await app.waitText('Books From');
    await app.sleep(2);
    const digital = await page.locator(DIGITAL).count();
    await app.note(`${co}: Digital menu ${digital ? 'shown' : 'not shown'}`);
    if (digital) {
      await app.click(DIGITAL, { note: 'expand Digital' });
      await app.sleep(1.5);
    }
    await app.screenshot(`TC_ABHA_003_menu_${co.replace(/\W+/g, '_')}`);
    await expect(page.locator(ABHA_MENU), `${co}: no "ABHA" child under Digital`).toHaveCount(0);
  });

  await test.step(`3. Open Sale > Bill > Create (F2)  [${co}]`, async () => {
    await newBill(app);
    await app.assertVisible('[formcontrolname="ledgerName"]', { note: 'the sale bill is open (Party box)' });
  });

  await test.step(`4. Look at the bill button bar for an "Abha" button  [${co}]`, async () => {
    await app.screenshot(`TC_ABHA_003_bill_${co.replace(/\W+/g, '_')}`);
    await expect(page.locator(ABHA_BTN), `${co}: no "Abha" button on the sale bill`).toHaveCount(0);
    await expect(page.getByText(/Abha\s*Status|Govt\.?\s*Abha/i).filter({ visible: true }), `${co}: no ABHA UI on the bill`).toHaveCount(0);
  });

  await test.step(`5. Press Esc to close the bill without saving  [${co}]`, async () => {
    await id.leaveSaleBill(app);
    await os.home(app);
  });
}

test('Pharma distributor (bustype 13) or retail/grocery company',
  { tag: ['@TC_ABHA_003', '@p2', '@abha', '@sale-bill'] }, async ({ app }) => {
  app.meta({ id: 'TC_ABHA_003', createsData: false });
  let saves: string[] = [];

  try {
    await test.step('1. Log in and select QA Pharma Distribution', async () => {
      await app.useCompany(PHARMA);
      saves = watchSaves(app.page);
    });

    await noAbhaIn(app, PHARMA);

    await test.step('6. Switch company to QA Grocery (or QA Garment) and repeat steps 2-5', async () => {
      await app.useCompany(GROCERY);
    });

    await noAbhaIn(app, GROCERY);
  } finally {
    await app.cleanup(async () => {
      await id.leaveSaleBill(app);
      await os.home(app);
    });
  }
  expect(saves, 'nothing is saved (no save request was sent)').toEqual([]);
});
