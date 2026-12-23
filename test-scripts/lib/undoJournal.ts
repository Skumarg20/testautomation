/**
 * Settings a test changed and has not yet put back, kept ON DISK (test-scripts/.auth/pending-settings.json).
 *
 * A test puts its Control Room changes back in the fixture teardown. A run that is stopped (Ctrl+C, a closed window,
 * the machine killing it for memory) never reaches the teardown, and the QA company kept the changed setting — the
 * next tests then ran on a wrong setup (seen 10-Dec-2026, stopping Babu's 48 tests). Every change is written here
 * the moment it is made and removed when it is put back; the next run puts back whatever is still listed BEFORE its
 * first test. The original value of a setting is the one before the FIRST unrecorded change (a later run never
 * overwrites it), so a run stopped twice still restores the true value.
 */
import { perLogin } from './loginFiles';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { PW_DIR, settings } from './config';

export interface Pending { company: string; label: string; orig: string; at: string }

/** The journal's file name. A second run queue on another login ($COMPANY_MAP set, 21-Dec-2026) keeps its own file per
 *  user: with one shared file each run would 'put back' the other's live changes before its first test (and drop the
 *  other's entries as 'not a QA test company'), and two read-modify-write cycles at once could lose an entry. */
export function journalName(): string {
  // since 22-Dec-2026 also any login with its own credentials (pool-run), not only a $COMPANY_MAP queue: lib/loginFiles.ts
  return perLogin('pending-settings.json');
}

const FILE = path.join(PW_DIR, '.auth', journalName());
const key = (p: { company: string; label: string }) => `${p.company.trim().toLowerCase()}|${p.label.trim().toLowerCase()}`;

export function pending(): Pending[] {
  try {
    const d = JSON.parse(fs.readFileSync(FILE, 'utf-8'));
    return Array.isArray(d) ? d : [];
  } catch {
    return [];
  }
}

function save(list: Pending[]): void {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(list, null, 1), 'utf-8');
  fs.renameSync(tmp, FILE);                       // never a half-written file
}

/** A setting was changed from `orig`: remember it (the first original wins). */
export function add(company: string, label: string, orig: string): void {
  if (!company || !label || orig == null) return;
  const list = pending();
  if (list.some((p) => key(p) === key({ company, label }))) return;
  list.push({ company: company.trim(), label: label.trim(), orig: String(orig), at: new Date().toISOString() });
  save(list);
}

/** The setting is back at its original value. */
export function remove(company: string, label: string): void {
  const list = pending();
  const left = list.filter((p) => key(p) !== key({ company, label }));
  if (left.length !== list.length) save(left);
}
