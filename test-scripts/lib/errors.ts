/**
 * The error kinds of the Python runner. Their NAMES matter: the step wrapper (app.ts) decides by them whether a
 * step failure fails the test, skips it, or blocks it (spec 0.4 step 6), exactly as step_runner.py does.
 */

class Named extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

/** A step did not do / find what it should (step_runner.StepFailed, an AssertionError in Python). */
export class StepFailed extends Named {}

/** The test is for another trade (expect_trade): SKIPPED, not failed. */
export class TradeMismatch extends Named {}

/** "You are not authorized": the module is off in the Control Room. SKIPPED (safety.ModuleNotEnabled). */
export class ModuleNotEnabled extends Named {}

/** The QA company could not be put in the state the test needs: BLOCKED, not failed (test_env). */
export class EnvironmentNotReady extends Named {
  missing?: string[];
}

/** The safety guard stopped a click on a dangerous element, or a popup could not be closed (safety.UnsafeClick). */
export class UnsafeClick extends Named {}

/** A write was about to happen in a company that is not a QA test company (qa_company.NotATestCompany). */
export class NotATestCompany extends Named {}

/** The app opened another company than the one double-clicked (qa_company.WrongCompanyOpened). */
export class WrongCompanyOpened extends Named {}

/** Control Room problems (control_room.ControlRoomNotOpen). */
export class ControlRoomNotOpen extends Named {}

/** A one-way Control Room setting the tool never changes (control_room.SettingLocked): SKIPPED by the Studio. */
export class SettingLocked extends Named {}

/** A feature is off in the Control Room (control_room.FeatureOff): SKIPPED by the Studio. */
export class FeatureOff extends Named {}

/** No transaction form is open (transaction_form.FormNotOpen). */
export class FormNotOpen extends Named {}

/** Save refused (writes off) or the bill did not save (transaction_form.SaveBlocked). */
export class SaveBlocked extends Named {}

/** A lookup pick failed (lookup.LookupFailed). */
export class LookupFailed extends Named {}

/** The sign-in could not finish (auth.LoginBlocked). */
export class LoginBlocked extends Named {}

/** MargBooks opened the login on another books server than the App URL (auth.WrongAppHost). */
export class WrongAppHost extends LoginBlocked {}

/** A registry key / selector found nothing (locator_store.LocatorNotFound). */
export class LocatorNotFound extends Named {}

export function errText(e: unknown): string {
  if (e instanceof Error) return e.message;
  return String(e);
}

/** Playwright's own timeout errors are named TimeoutError. */
export function isTimeout(e: unknown): boolean {
  return e instanceof Error && (e.name === 'TimeoutError' || /Timeout \d+ms exceeded/.test(e.message));
}
