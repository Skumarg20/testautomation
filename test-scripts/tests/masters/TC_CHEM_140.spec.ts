// TC_CHEM_140: Salt name longer than 80 characters and indication longer than 40 are cut or refused   (P3)
// Source: test-cases/trades/trade_chemist_pharma.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps
// below, word for word).
// Company: QA Chemist (business type 5).
// Test data the script makes itself: the salt name is 'QA140' + a run stamp + 'A's up to 81 characters (sheet: 81 x 'A'; the
// stamp keeps every run's salt apart). When the salt is saved it is deleted at the end.
// Screens: Salt List / Create Salt / Modify Salt as masters/TC_CHEM_132 (#txtSaltName, More Info #purpose, #txtIndication,
// #btn-Save). Limits from usp_SALTMasterUpdate (@name nvarchar(80), @indication nvarchar(40), @code nvarchar(20)).
// Data note: add.salt.component.html has no Code box (sheet step 5 "if a Code field is shown"): a box captioned 'Code' is
// filled only when the form shows one.
// Expected (sheet): Name keeps at most 80 characters, Indication at most 40, Code at most 20 (input stops or a validation
// message is shown); no server / exception error on Save; if saved, the reopened salt shows exactly 80 / 40 characters.
// Destructive: may create one salt; it is deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';

const CO = 'QA Chemist';
const M = 'ngb-modal-window';
const CODE = `xpath=(//${M}//label[normalize-space()="Code"]/following::input[not(@type="hidden")][1])[1]`;
const VALIDATION = /max(imum)?\s*(length|\d+)|characters?|too long|not more than|allowed/i;
const ERROR = /exception|server error|something went wrong|internal error|error occurred/i;

async function saltList(app: App): Promise<void> {
  await os.home(app);
  await app.openScreen('salt');
  await app.waitText('Salt List');
  await app.sleep(2);
}

/** Type `text` key by key into `sel` (so a maxlength stops the input as it does for a user); returns what the box keeps. */
async function typeAndRead(app: App, sel: string, text: string, what: string): Promise<string> {
  await app.click(sel, { insideModal: true, note: what });
  await app.press('Control+a', { target: sel });
  await app.page.locator(sel).first().pressSequentially(text, { delay: 10 }).catch(() => undefined);
  return app.readValue(sel, what.replace(/\W+/g, '_'), { note: `${what}: what the box keeps` });
}

test('Salt name longer than 80 characters and indication longer than 40 are cut or refused',
  { tag: ['@TC_CHEM_140', '@p3', '@masters', '@chemist'] }, async ({ app }) => {
  app.meta({ id: 'TC_CHEM_140', createsData: true });
  const stamp = os.freshName('QA140').replace(/_/g, '');
  const name81 = (stamp + 'A'.repeat(81)).slice(0, 81);
  const ind41 = 'I'.repeat(41);
  const code21 = 'C'.repeat(21);
  let nameKept = '';
  let indKept = '';
  let saved = false;
  const page = app.page;
  const messages = async () => (await page.locator(`${M}:visible, .notifier__notification, .invalid-feedback:visible, .text-danger:visible`)
    .allInnerTexts().catch(() => [] as string[])).join(' | ').replace(/\s+/g, ' ');

  try {
    await app.useCompany(CO);

    await test.step('1. Open Master > Inventory Master > Salt > Create', async () => {
      await saltList(app);
      await app.press('F2', { note: 'Create/F2' });
      await app.waitText('Create Salt');
      await app.sleep(2);
    });

    await test.step("2. In Name type 81 characters (e.g. 81 x 'A')", async () => {
      nameKept = await typeAndRead(app, '#txtSaltName', name81, 'Name (81 characters)');
    });

    await test.step('3. Tick More Info if needed to show the other fields', async () => {
      if (!app.failed && !(await page.locator('#txtIndication').isVisible().catch(() => false))) await app.click('#purpose', { note: 'More Info' });
      await app.sleep(1);
    });

    await test.step('4. In Indication type 41 characters', async () => {
      indKept = await typeAndRead(app, '#txtIndication', ind41, 'Indication (41 characters)');
    });

    await test.step('5-6. If a Code field is shown, type 21 characters; count the characters kept in each field', async () => {
      const said = await messages();
      await app.note(`kept: Name ${nameKept.length}, Indication ${indKept.length}; messages: ${said || '(none)'}`);
      if (!app.failed) {
        if (nameKept.length > 80) expect(said, 'Name: input stops at 80 or a validation message is shown').toMatch(VALIDATION);
        else expect(nameKept, 'Name keeps at most 80 characters (the first 80 typed)').toBe(name81.slice(0, 80));
        if (indKept.length > 40) expect(said, 'Indication: input stops at 40 or a validation message is shown').toMatch(VALIDATION);
        else expect(indKept, 'Indication keeps at most 40 characters').toBe(ind41.slice(0, 40));
      }
      if (!app.failed && (await page.locator(CODE).isVisible().catch(() => false))) {
        const codeKept = await typeAndRead(app, CODE, code21, 'Code (21 characters)');
        if (codeKept.length > 20) expect(await messages(), 'Code: input stops at 20 or a validation message is shown').toMatch(VALIDATION);
        else expect(codeKept.length, 'Code keeps at most 20 characters').toBe(20);
      } else {
        await app.note('no Code field on the Create Salt form (sheet step 5 applies only when it is shown)');
      }
      await app.screenshot('TC_CHEM_140_typed');
    });

    await test.step('7. Click Save', async () => {
      const toasts = os.watchToasts(app);
      await app.click('#btn-Save', { insideModal: true, note: 'Save' });
      await app.sleep(3);
      const said = `${await toasts()} | ${await messages()}`;
      await app.note(`after Save: ${said}`);
      await app.screenshot('TC_CHEM_140_saved');
      if (!app.failed) expect(said, 'no server / exception error on Save').not.toMatch(ERROR);
      saved = /Saved Successfully|Record Saved/i.test(said);
      await app.click('#btn-Close', { optional: true, insideModal: true });
      await app.click('#btnYes', { optional: true, insideModal: true });
      await app.sleep(1.5);
    });

    await test.step('8. Read any message; if saved, reopen the salt from the list', async () => {
      await saltList(app);
      await app.fill('#SearchBox', name81.slice(0, 20), { note: 'Search the salt' });
      await app.sleep(3);
      const row = `xpath=//div[@role="row"][.//div[@col-id="name"][starts-with(normalize-space(),"${name81.slice(0, 20)}")]]`;
      const listed = await page.locator(row).count().catch(() => 0);
      await app.note(`saved message: ${saved}; rows in the Salt List: ${listed}`);
      if (listed) {
        saved = true;
        await app.click(`${row}//button[starts-with(@id,"Grideditbtn")]`, { note: 'Open the salt' });
        await app.waitText('Modify Salt');
        await app.sleep(2);
        if (!app.failed && !(await page.locator('#txtIndication').isVisible().catch(() => false))) await app.click('#purpose', { optional: true });
        const n = await app.readValue('#txtSaltName', 'nameAfter');
        const ind = await app.readValue('#txtIndication', 'indAfter');
        await app.screenshot('TC_CHEM_140_reopened');
        if (!app.failed) {
          expect(n.length, 'the reopened salt name has exactly 80 characters').toBe(80);
          expect(ind.length, 'the reopened indication has exactly 40 characters').toBe(40);
        }
        await app.click('#btn-Close', { optional: true, insideModal: true });
        await app.click('#btnYes', { optional: true, insideModal: true });
      }
    });
  } finally {
    await app.cleanup(async () => {
      await app.press('Escape', { optional: true });
      await app.click('#btnYes', { optional: true, insideModal: true });
      if (saved) {
        await saltList(app);
        await app.fill('#SearchBox', name81.slice(0, 20), { optional: true });
        await app.sleep(3);
        const row = `xpath=//div[@role="row"][.//div[@col-id="name"][starts-with(normalize-space(),"${name81.slice(0, 20)}")]]`;
        await app.click(row, { optional: true });
        await app.click(`${row}//button[starts-with(@id,"Griddeletetbtn")]`, { optional: true });
        await app.click('#btnYes', { optional: true, insideModal: true });
        await app.sleep(2);
      }
      await os.home(app);
    });
  }
});
