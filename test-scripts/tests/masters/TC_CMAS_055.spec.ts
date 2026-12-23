// TC_CMAS_055: Create a Cost Centre under a group; a centre without a group is refused   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself (fresh names per run): group QA_CCG_CMAS_055_<time> (the sheet's QA_CCG_1), centres
// QA_CC1_CMAS_055_<time> (QA_CC_1, under the group) and QA_CC2_CMAS_055_<time> (QA_CC_2, no group).
// Data notes: company QA Billing General (sheet). Cost Centre Management = Yes (select#ddl411, QA value No) is set with
// app.ensureSetting and put back by the fixture. Screens from backend/knowledge/accounts.yaml (code-kb, never seen live):
// the name field is the input after the 'Name' label (sheet: label UNVERIFIED), Under Group a select.
// Expected (sheet): QA_CC_1 is saved and listed under QA_CCG_1; QA_CC_2 is refused (Under Group required) and not listed.
// Destructive: creates a group and a centre (and QA_CC_2 if the app saves it anyway); all deleted at the end.
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const COMPANY = 'QA Billing General';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test('Create a Cost Centre under a group; a centre without a group is refused → QA_CC_1 under QA_CCG_1 saved and listed under it → QA_CC_2 without Under Group refused and not listed',
  { tag: ['@TC_CMAS_055', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_055', createsData: true });
  const g1 = os.freshName('QA_CCG_CMAS_055');
  const cc1 = os.freshName('QA_CC1_CMAS_055');
  const cc2 = os.freshName('QA_CC2_CMAS_055');
  let said1 = '';
  let said2 = '';

  try {
    await test.step('1. Log in as an Admin user (all Master rights) and open the company QA Billing General', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Cost Centre Management = Yes');
      await ccMake(app, 'group', g1);   // precondition: group QA_CCG_1 exists
    });

    await test.step('2. Open Master > Accounts Master > Cost Centre > Cost Centre Master', async () => {
      await ccList(app, 'centre');
    });

    await test.step('3-6. Press F2 (Create); type QA_CC_1 in the cost centre name field; in Under Group select QA_CCG_1; press F10 (Save) and read the message', async () => {
      said1 = await ccCreate(app, cc1, g1);
      halt(app);
      expect(said1, 'QA_CC_1 is saved').toMatch(/success/i);
      await app.press('Escape', { optional: true, ifText: 'Under Group', note: 'Close the popup when it stays open' });
      await app.sleep(1.5);
    });

    await test.step('7-8. Press F2 again, type QA_CC_2, leave Under Group empty; press F10 and read the message', async () => {
      said2 = await ccCreate(app, cc2);
      await app.screenshot('TC_CMAS_055_no_group');
      halt(app);
      expect(said2, 'QA_CC_2 is not saved').not.toMatch(/success/i);
      // message text from the code (accounts.yaml): "Select a Cost Centre Group!"
      expect(said2, 'QA_CC_2 is refused: Under Group is required').toMatch(/Select a Cost Centre Group|Under Group|group/i);
      await os.home(app);
    });

    await test.step('9. Look at the Cost Centre Master list', async () => {
      await ccList(app, 'centre');
      halt(app);
      // QUESTION: the list layout is not known (group column in the centre's row, or a tree under the group); the row is
      // taken to show its Under Group
      const underGroup = await app.page.locator(`xpath=${CC_ROW(cc1)}[.//*[normalize-space(text())="${g1}"]]`).count().catch(() => 0);
      expect(await ccRows(app, cc1), 'QA_CC_1 is listed').toBeGreaterThan(0);
      expect(underGroup, 'QA_CC_1 is listed under QA_CCG_1 (its row shows the group)').toBeGreaterThan(0);
      expect(await ccRows(app, cc2), 'QA_CC_2 is not listed').toBe(0);
    });
  } finally {
    await app.cleanup(async () => {
      await ccRemove(app, 'centre', cc2);
      await ccRemove(app, 'centre', cc1);
      await ccRemove(app, 'group', g1);
      await os.home(app);
    });
  }
});
// ------------------------------------------------------------------------------------------------ local steps (Cost Centre)
// Screens: backend/knowledge/accounts.yaml 'Cost Centre Group / Cost Centre Master' (routes /mstr/costcentregroup and
// /mstr/costcentre, one list component, a Create popup with Name / Description / Under Group / Status; messages
// "Cost Centre name is required!", "Select a Cost Centre Group!"). Popup keys as accounting/TC_CMAS_058 (NOT run yet).

const LAST = '(//ngb-modal-window)[last()]';
const CC_ROW = (n: string) => `//*[@role="row" or self::tr][.//*[normalize-space(text())="${n}"]]`;

/** The Cost Centre Group list (`group`) or the Cost Centre Master list. */
async function ccList(app: App, kind: 'group' | 'centre'): Promise<void> {
  await os.home(app);
  await app.goto(kind === 'group' ? '/mstr/costcentregroup' : '/mstr/costcentre', { note: kind === 'group'
    ? 'Master > Accounts Master > Cost Centre > Cost Centre Group' : 'Master > Accounts Master > Cost Centre > Cost Centre Master' });
  await app.waitText(kind === 'group' ? 'Cost Centre Group' : 'Cost Centre');
  await app.sleep(3);
}

/** Rows of the open list that show `name`. */
async function ccRows(app: App, name: string): Promise<number> {
  return app.page.locator(`xpath=${CC_ROW(name)}`).count().catch(() => 0);
}

/** In the open list: F2 (Create) and fill the popup; `group` goes in Under Group. Returns the save's toasts/windows. */
async function ccCreate(app: App, name: string, group?: string): Promise<string> {
  await app.press('F2', { note: 'F2 (Create)' });
  await app.sleep(2);
  if (!(await app.page.locator(`xpath=${LAST}`).count())) {
    await app.click('xpath=//button[contains(normalize-space(.),"Create")]', { note: 'Create' });
    await app.sleep(2);
  }
  await app.fill(`xpath=${LAST}//*[normalize-space(text())="Name"]/following::input[1]`, name, { insideModal: true, note: `Name ${name}` });
  if (group) await app.select(`xpath=${LAST}//*[normalize-space(text())="Under Group"]/following::select[1]`, group, { insideModal: true, note: `Under Group ${group}` });
  const toasts = os.watchToasts(app);
  await app.press('F10', { note: 'F10 (Save)' });
  for (let t = 0; t < 32 && !(await toasts()); t++) await app.page.waitForTimeout(250);
  await app.page.waitForTimeout(1000);
  const said = `${await toasts()} ${(await om.windowsText(app)).replace(/\s+/g, ' ')}`.trim();
  await app.note(`Save of ${name}: ${said}`);
  return said;
}

/** A group (under `parent` when given) or a centre (under `group`), made as test data and checked listed. */
async function ccMake(app: App, kind: 'group' | 'centre', name: string, under?: string): Promise<void> {
  await ccList(app, kind);
  const said = await ccCreate(app, name, under);
  if (app.pendingFailure) throw app.pendingFailure;
  expect(said, `test data ${name} is saved`).toMatch(/success/i);
  await ccList(app, kind);
  expect(await ccRows(app, name), `test data ${name} is listed`).toBeGreaterThan(0);
}

/** In the open list: select the row of `name`, its Delete icon (Action column), Yes. Returns the toasts/windows. */
async function ccDelete(app: App, name: string): Promise<string> {
  const toasts = os.watchToasts(app);
  await app.click(`xpath=(${CC_ROW(name)}//*[normalize-space(text())="${name}"])[1]`, { note: `Select ${name}` });
  await app.click(`xpath=(${CC_ROW(name)}//*[self::button or self::a or self::i or self::span][starts-with(@id,"Griddeletetbtn") or contains(@title,"Delete") or contains(@class,"delete")])[1]`,
    { note: 'Delete icon in the Action column' });
  await app.sleep(1.5);
  await app.click('ngb-modal-window #btnYes >> visible=true', { insideModal: true, note: 'Yes on the confirmation' });
  for (let t = 0; t < 32 && !(await toasts()); t++) await app.page.waitForTimeout(250);
  await app.page.waitForTimeout(1000);
  return `${await toasts()} ${(await om.windowsText(app)).replace(/\s+/g, ' ')}`.trim();
}

/** Clean-up: delete `name` from its list when it is there. */
async function ccRemove(app: App, kind: 'group' | 'centre', name: string): Promise<void> {
  await ccList(app, kind);
  if (await ccRows(app, name)) await ccDelete(app, name);
}
