// TC_CMAS_071: Rename the Agency caption in Control Room and see it on Create Item and Agency master   (P3)
// Source: D:\Merged_Test_Cases.xlsx (Tester Priyanka, remark "Working fine") + test-cases/trades/common_masters_admin.yaml.
// Steps (sheet): Control Room, search 'Agency Master', change its caption / rename text to QA Brand, save; Alt+I > F2:
// read the label of the former Company field, Esc; Master > Inventory Master > Agency: heading and 'Agency Name' label;
// party-wise agency discount of QA_Party_Debtor: heading; restore the caption to Company.
// Expected (sheet): Create Item shows 'QA Brand' instead of 'Company'; Agency master and the party-wise agency discount
// heading show 'QA Brand'.
// Control Room (live probe 25-Dec-2026, anuj, QA GST Billing General): the 'Agency Master' row has select#ddl1020 (Yes/No)
// and the caption text box #ddl1020_input in the same row. Saved on the screen with Esc > 'Save Changes ?' > Save >
// 'page need to refresh' > OK (lib/crUi.escSave).
// Code (code-kb): the caption is profilerItemModel.agencyText (setting 9, index 3, default 'Company'); the party-wise
// discount page title is 'Party Wise ' + agencyText + ' Discount' (ledger.component.ts) and LedgerDiscountComponent's
// heading is agencyText (ledger_discount.component.ts:364/409); the Agency form's name label is "Agency Name" with the
// Control Room text.
// Setting put-back: ensureSetting only sets drop-downs / check boxes, not a caption text box, so the caption read
// before the change is typed back on the same screen in the clean-up (finally) and read back; Agency Master = Yes
// (the drop-down) goes through ensureSetting, so the fixture puts it back.
// Company: QA GST Billing General (the sheet's QA Billing General: the run login's QA Billing General has no QA test
// data; QA_Party_Debtor is ensured from lib/qa_data.json).
// Destructive: changes the caption and puts it back; nothing else is saved.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as ui from '../../lib/crUi';
import { ensureQaData } from '../../lib/qaData';

const COMPANY = 'QA GST Billing General';
const PARTY = 'QA_Party_Debtor';
const CAPTION = 'QA Brand';
const CAPTION_BOX = '#ddl1020_input';
const M = 'ngb-modal-window';

/** Control Room open and narrowed to the 'Agency Master' row. */
async function agencyRow(app: App): Promise<void> {
  await ui.openControlRoom(app);
  await ui.search(app, 'Agency Master');
  await app.assertVisible(CAPTION_BOX, { note: "'Agency Master' row with its caption box" });
}

/** The caption in the Control Room box right now. */
const captionNow = async (app: App) => (await app.page.locator(CAPTION_BOX).first().inputValue()).trim();

/** Type `text` in the caption box, then Esc > Save > OK; reopen and return what the box shows. */
async function setCaption(app: App, text: string): Promise<string> {
  // no early return on app.failed: in the clean-up of a failed run the caption must still be put back (run 2, 25-Dec)
  await agencyRow(app);
  if ((await captionNow(app)) !== text) {
    await app.fill(CAPTION_BOX, text, { note: `Agency Master caption = ${text}` });
    await app.press('Tab', { note: 'leave the caption box' });
    await app.sleep(1);
    await ui.escSave(app);
    await agencyRow(app);
  }
  const now = await captionNow(app).catch(() => '');
  await app.press('Escape', { note: 'Leave the Control Room' });
  await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true, note: "Don't Save (nothing changed)" });
  await app.sleep(2);
  return now;
}

/** Text of the label in the same form row as `css` (the caption before the box). */
async function labelOf(app: App, css: string): Promise<string> {
  return app.page.locator(css).first().evaluate((el) => {
    let r: HTMLElement | null = el as HTMLElement;
    for (let i = 0; i < 5 && r; i++) {
      r = r.parentElement;
      const lab = r?.querySelector('label');
      if (lab && (lab.innerText || '').trim()) return (lab.innerText || '').replace(/\s+/g, ' ').trim();
    }
    return '';
  }).catch(() => '');
}

/** Visible headings / titles of the screen and of open windows. */
async function headings(app: App): Promise<string[]> {
  return app.page.evaluate(() => [...document.querySelectorAll('h1, h2, h3, h4, h5, h6, .modal-title, .page-title, .card-title, .heading')]
    .filter((e) => (e as HTMLElement).offsetParent)
    .map((e) => ((e as HTMLElement).innerText || '').replace(/\s+/g, ' ').trim()).filter(Boolean)).catch(() => [] as string[]);
}

/** Side menu: search `search` and click the first menu path matching `re`. Returns the path clicked. */
async function menu(app: App, search: string, re: RegExp): Promise<string> {
  await os.home(app);
  await app.hover('#lft-dropdown', { note: 'Side menu' });
  await app.sleep(1);
  await app.fill('input[placeholder="Type to search"]', search, { insideModal: true, note: `Menu search: ${search}` });
  await app.sleep(2);
  const paths = (await app.page.locator('xpath=//p[contains(normalize-space(),"Master /")]').allInnerTexts().catch(() => [] as string[]))
    .map((t) => t.replace(/\s+/g, ' ').trim());
  const hit = paths.find((p) => re.test(p)) ?? '';
  await app.note(`menu '${search}': ${JSON.stringify(paths.slice(0, 8))} -> ${hit || '(none)'}`);
  expect(hit, `the side menu offers ${re}`).not.toBe('');
  await app.click(`xpath=//p[normalize-space()="${hit}"]`, { insideModal: true, note: hit });
  await app.sleep(3);
  return hit;
}

/** Close the open windows and the Modify Party form WITHOUT saving (No to any save question, Yes to 'close?'). */
async function leaveLedger(app: App): Promise<void> {
  for (let i = 0; i < 4 && (await app.page.locator(`${M}:visible`).count()); i++) {
    const text = ((await app.page.locator(`${M}:visible`).last().innerText().catch(() => '')) || '');
    if (/save/i.test(text) && (await app.page.locator(`${M}:visible #btnNo`).count())) await app.click(`${M} #btnNo >> visible=true`, { insideModal: true, note: 'Do not save' });
    else if (/close\?/i.test(text)) await app.click(`${M} #btnYes >> visible=true`, { insideModal: true, note: 'Close: Yes' });
    else await app.press('Escape', { note: 'Close the window' });
    await app.sleep(1.5);
  }
  if (await os.seen(app, 'Modify Party')) {
    await app.click('#btn-Close', { note: 'Esc Close (Modify Party, not saved)' });
    await app.sleep(1.5);
    const text = ((await app.page.locator(`${M}:visible`).last().innerText().catch(() => '')) || '');
    if (/save/i.test(text)) await app.click(`${M} #btnNo >> visible=true`, { insideModal: true, optional: true, note: 'Do not save' });
    else await app.click(`${M} #btnYes >> visible=true`, { insideModal: true, optional: true, note: 'Close: Yes' });
    await app.sleep(1.5);
  }
  await os.home(app);
}

test('Rename Agency Caption In Control Room → QA GST Billing General → Control Room Agency Master Caption QA Brand → Save → Create Item Shows QA Brand Instead Of Company → Agency Master Heading And Name Label Show QA Brand → Party Wise Discount Of QA_Party_Debtor Heading Shows QA Brand → Caption Restored',
  { tag: ['@TC_CMAS_071', '@p3', '@masters', '@controlroom'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_071', createsData: false });
  let original = '';
  try {
    await test.step('1. Log in as an Admin user and open the company (QA_Party_Debtor ensured)', async () => {
      await app.useCompany(COMPANY);
      const data = await ensureQaData(app, [PARTY], (m) => console.log(`  [data] ${m}`));
      expect(data.failed, `test data ${PARTY} is there`).toEqual({});
      await app.ensureSetting('Agency Master = Yes');
    });

    await test.step(`2. Control Room: search 'Agency Master', change its caption to ${CAPTION} and save`, async () => {
      await agencyRow(app);
      if (app.failed) return;
      original = await captionNow(app);
      await app.note(`Agency Master caption was '${original}'`);
      // a run stopped before its clean-up can leave QA Brand: the sheet's restore value is Company
      if (!original || original === CAPTION) original = 'Company';
      await app.press('Escape');
      await app.click(ui.DONT_SAVE_BTN, { optional: true, insideModal: true });
      await app.sleep(2);
      const now = await setCaption(app, CAPTION);
      if (app.failed) return;
      expect(now, `the Control Room keeps the caption ${CAPTION}`).toBe(CAPTION);
    });

    await test.step(`3-5. Alt+I > F2 'Create Item': the former Company field reads ${CAPTION}; Esc`, async () => {
      await os.home(app);
      await app.press('Alt+i', { note: 'Item List (Alt+I)' });
      await app.waitText('Item List');
      await app.sleep(3);
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Item');
      await app.sleep(3);
      if (!(await app.page.locator('#txtProduct:visible').count())) {
        await app.press('F2', { note: 'Create/F2 again (the Create Item form did not open)' });
        await app.sleep(3);
      }
      if (app.failed) return;
      const label = await labelOf(app, '#txtcompName');
      await app.note(`Create Item: label of the former Company field = '${label}'`);
      await app.screenshot('TC_CMAS_071_create_item');
      expect(label, `Create Item shows '${CAPTION}' on the former Company field`).toContain(CAPTION);
      expect(label, "the label no longer reads 'Company'").not.toMatch(/^Company\b/);
      await os.home(app);
    });

    await test.step(`6. Master > Inventory Master > Agency: the heading and the 'Agency Name' label show ${CAPTION}`, async () => {
      await menu(app, 'Agency', /^Master \/ Inventory Master \/ (Agency|QA Brand)$/);
      if (app.failed) return;
      const listHeads = await headings(app);
      await app.note(`Agency list headings: ${JSON.stringify(listHeads)}`);
      await app.screenshot('TC_CMAS_071_agency_list');
      expect(listHeads.join(' | '), `the Agency master heading shows '${CAPTION}'`).toContain(CAPTION);
      await app.press('F2', { note: 'Create/F2: the Agency form' });
      await app.sleep(3);
      const nameLabel = await labelOf(app, '#txtCName');
      const formHeads = await headings(app);
      await app.note(`Agency form: headings ${JSON.stringify(formHeads)}, name label '${nameLabel}'`);
      await app.screenshot('TC_CMAS_071_agency_form');
      expect(nameLabel, `the 'Agency Name' label shows '${CAPTION}'`).toContain(CAPTION);
      await os.home(app);
    });

    await test.step(`7. Party-wise agency discount of ${PARTY} (Master > Accounts Master > Ledger): its heading shows ${CAPTION}`, async () => {
      // run 2/3: the Discount window row is the label 'Party wise Agency Discount' (lower-case 'wise') + its own 'Add Details'
      // button; run 3 clicked the label (no window opened), so the row's button is clicked (fix not run yet).
      // live 25-Dec-2026 (run 1 + probe): the side menu has no 'Party Wise Agency Discount' entry (Discount Master holds
      // only Agency General Discount / Item wise Discount); as the sheet says, it is reached from the ledger: Ledger List
      // (Alt+L) > QA_Party_Debtor > Edit 'Modify Party' > tab 'Others' > Discount '+ Add Details' (#btnDiscounts) > the
      // Discount window's 'Party Wise ... Discount' > LedgerDiscountComponent, whose heading is the caption (code-kb).
      await os.home(app);
      await app.press('Alt+l', { note: 'Master > Accounts Master > Ledger (Alt+L)' });
      await app.waitText('Ledger List');
      await app.sleep(3);
      const box = app.page.locator('input[placeholder="Search here.."]:visible').first();
      await box.click();
      await box.pressSequentially(PARTY, { delay: 100 });   // never cleared with Delete (a list takes it as 'delete the record')
      await app.sleep(3);
      const row = `xpath=//div[@role="row"][.//div[@role="gridcell"][normalize-space()="${PARTY}"]]`;
      await app.click(row, { note: `Row ${PARTY}` });
      await app.click(`${row}//button[starts-with(@id,"Grideditbtn")]`, { note: `Edit ${PARTY}` });
      await app.waitText('Modify Party');
      await app.sleep(3);
      await app.click('xpath=//*[self::a or self::li or self::button or self::span][normalize-space()="Others"][not(ancestor::ngb-modal-window)] >> visible=true', { note: "tab 'Others'" });
      await app.sleep(1.5);
      await app.click('#btnDiscounts', { note: "Discount '+ Add Details'" });
      await app.sleep(2.5);
      const discountWin = (await app.page.locator(`${M}:visible`).allInnerTexts().catch(() => [] as string[])).join(' | ').replace(/\s+/g, ' ').slice(0, 300);
      await app.note(`Discount window: ${discountWin}`);
      await app.click(`xpath=(//${M})[last()]//*[not(self::button)][contains(translate(normalize-space(text()),"PARTYWISE","partywise"),"party wise")]/following::button[normalize-space()="Add Details"][1] >> visible=true`, { insideModal: true, note: "Discount window: 'Party wise Agency Discount' > Add Details" });
      await app.sleep(3);
      if (app.failed) return;
      const winHeads = await headings(app);
      const winText = (await app.page.locator(`${M}:visible`).allInnerTexts().catch(() => [] as string[])).join(' | ').replace(/\s+/g, ' ').slice(0, 300);
      await app.note(`Party-wise agency discount: headings ${JSON.stringify(winHeads)}; windows: ${winText}`);
      await app.screenshot('TC_CMAS_071');
      // The window title stays 'Party Wise Agency Discount'; the caption shows in the grid's column headings
      // ('QA Brand Name', 'Ban QA Brand'), which is where the tester saw it.
      const cols = (await app.page.locator(`xpath=(//${M})[last()]//*[@role="columnheader"]`).allInnerTexts().catch(() => [] as string[]))
        .map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean);
      await app.note(`Party-wise agency discount: title ${JSON.stringify(winHeads)}; column headings ${JSON.stringify(cols)}`);
      expect(cols, `the party-wise agency discount grid heading shows '${CAPTION} Name'`).toContain(`${CAPTION} Name`);
      expect(cols, `the party-wise agency discount grid heading shows 'Ban ${CAPTION}'`).toContain(`Ban ${CAPTION}`);
      await leaveLedger(app);
    });
  } finally {
    await app.cleanup(async () => {
      await os.home(app);
      if (original) {
        const back = await setCaption(app, original);
        await app.note(`Step 8: Agency Master caption restored to '${back}'`);
        if (back !== original) throw new Error(`the Agency Master caption could not be put back to '${original}' (shows '${back}')`);
      }
      await os.home(app);
    });
  }
});
