// TC_CMAS_054: Delete a Cost Centre Group that has sub-groups or centres is refused   (P2)
// Source: test-cases/trades/common_masters_admin.yaml (draft, no steps) + backend/config/case_details.json (the sheet steps below, word for word).
// Test data the script makes itself (fresh names per run, for the sheet's QA_CCG_1 / QA_CCG_1a / QA_CC_1):
//   group QA_CCG_CMAS_054_<time>, its child group QA_CCG1a_CMAS_054_<time> (Under Group = the first) and the cost centre
//   QA_CC_CMAS_054_<time> under the first group, so the group has both a sub-group and a centre.
// Data notes: company QA Billing General (sheet; Cost Centre is trade-independent). Setting Cost Centre Management = Yes
// (select#ddl411; QA value No) is set with app.ensureSetting and put back by the fixture after the test.
// The Cost Centre screens were never seen live by this repo: list/popup keys from backend/knowledge/accounts.yaml
// (code-kb, no UI check). The Delete icon of the Action column is found by its id / title / class.
// Expected (sheet): deletion is refused with a message that the group has sub-groups / cost centres; QA_CCG_1, QA_CCG_1a
// and QA_CC_1 all remain.
// Destructive: creates two groups and a centre; they are deleted at the end (centre, child group, group).
// Written 16-Dec-2026 from the sheet steps; NOT run yet.
import { test, expect } from '../../lib/fixtures';
import type { App } from '../../lib/app';
import * as os from '../../lib/outstandingSteps';
import * as om from '../../lib/outstandingMoreSteps';

const COMPANY = 'QA Billing General';
const halt = (app: App) => { if (app.pendingFailure) throw app.pendingFailure; };

test('Delete a Cost Centre Group that has sub-groups or centres is refused → group with a child group and a centre → Delete → Yes → refused with a sub-group / cost centre message → all three remain',
  { tag: ['@TC_CMAS_054', '@p2', '@masters', '@cost-centre'] }, async ({ app }) => {
  app.meta({ id: 'TC_CMAS_054', createsData: true });
  const g1 = os.freshName('QA_CCG_CMAS_054');
  const g1a = os.freshName('QA_CCG1a_CMAS_054');
  const cc1 = os.freshName('QA_CC_CMAS_054');
  let said = '';

  try {
    await test.step('1. Log in as an Admin user (all Master rights) and open the company QA Billing General', async () => {
      await app.useCompany(COMPANY);
      await app.ensureSetting('Cost Centre Management = Yes');
      // precondition data: group, child group under it, centre under the group
      await ccMake(app, 'group', g1);
      await ccMake(app, 'group', g1a, g1);
      await ccMake(app, 'centre', cc1, g1);
    });

    await test.step('2. Open Master > Accounts Master > Cost Centre > Cost Centre Group (the group list opens)', async () => {
      await ccList(app, 'group');
    });

    await test.step('3-5. Select QA_CCG_1 in the list; click the Delete icon in the Action column (or press Del); click Yes on the confirmation', async () => {
      said = await ccDelete(app, g1);
      await app.screenshot('TC_CMAS_054_after_delete');
    });

    await test.step('6. Read the message and look at the list', async () => {
      halt(app);
      await app.note(`Delete of ${g1}: ${said || '(no message read)'}`);
      expect(said, 'the delete is refused: no "deleted successfully"').not.toMatch(/deleted\s+successfully/i);
      // QUESTION: the refusal text is UNVERIFIED (sheet); it must speak of the sub-groups / cost centres of the group
      expect(said, 'the message says the group has sub-groups / cost centres').toMatch(/sub[\s-]*group|child|cost\s*cent(re|er)/i);
      await ccList(app, 'group');
      halt(app);
      expect(await ccRows(app, g1), `${g1} (QA_CCG_1) remains`).toBeGreaterThan(0);
      expect(await ccRows(app, g1a), `${g1a} (QA_CCG_1a) remains`).toBeGreaterThan(0);
      await ccList(app, 'centre');
      halt(app);
      expect(await ccRows(app, cc1), `${cc1} (QA_CC_1) remains`).toBeGreaterThan(0);
    });
  } finally {
    await app.cleanup(async () => {
      await ccRemove(app, 'centre', cc1);
      await ccRemove(app, 'group', g1a);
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
