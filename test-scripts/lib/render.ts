/**
 * Templating of step strings (step_runner.render, spec B) and the run-time date rebasing (test_env.rebase_dates,
 * spec 0.1.3), plus the {{generators}} of backend/framework/data_factory.py.
 *
 * Order of substitution, as in Python: {{name}} -> {ctx.x±N} -> {today±N} -> {month_start}/{month} -> {now}.
 */
import { settings } from './config';
import { StepFailed } from './errors';

// ---------------------------------------------------------------- dates (local machine date, dd-mm-yyyy)

const pad = (n: number, w = 2) => String(n).padStart(w, '0');
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function dmy(d: Date): string {
  return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
}

/** Today's date at local midnight, plus `days`. */
export function today(days = 0): Date {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
}

/** test_env._parse_day: "2026-11-20", "20-11-2026" or "20-Nov-2026" -> local date, else null. */
export function parseDay(s: string | undefined | null): Date | null {
  const t = String(s ?? '').slice(0, 11).trim();
  let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  if (m) return valid(+m[1], +m[2], +m[3]);
  m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(t);
  if (m) return valid(+m[3], +m[2], +m[1]);
  m = /^(\d{2})-([A-Za-z]{3})-(\d{4})$/.exec(t);
  if (m) {
    const mi = MONTHS.findIndex((x) => x.toLowerCase() === m![2].toLowerCase());
    if (mi >= 0) return valid(+m[3], mi + 1, +m[1]);
  }
  return null;
}

function valid(y: number, mo: number, d: number): Date | null {
  const dt = new Date(y, mo - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === mo - 1 && dt.getDate() === d ? dt : null;
}

const dayDiff = (a: Date, b: Date) => Math.round((Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())
  - Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())) / 86400000);

// ---------------------------------------------------------------- {{generators}} (data_factory.resolve)

const stamp = () => String(Date.now() % 10_000_000);
const randInt = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
const pick = <T>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)];
const letters = (n: number) => Array.from({ length: n }, () => String.fromCharCode(65 + randInt(0, 25))).join('');
const digits = (n: number) => Array.from({ length: n }, () => String(randInt(0, 9))).join('');

/** Faker('en_IN').company() stand-in (no npm dependency): "<Surname> <Kind>". */
const SURNAMES = ['Sharma', 'Verma', 'Gupta', 'Agarwal', 'Mehta', 'Iyer', 'Reddy', 'Nair', 'Joshi', 'Kapoor', 'Bansal', 'Malhotra'];
const KINDS = ['Traders', 'Enterprises', 'Pharma', 'Agencies', 'Stores', 'and Sons', 'Industries', 'Distributors'];

const GENERATORS: Record<string, () => string> = {
  config_password: () => settings.PASSWORD,
  config_user: () => settings.USER,
  item_name: () => `QA_ITEM_${stamp()}`,
  party_name: () => `QA_${`${pick(SURNAMES)} ${pick(KINDS)}`.replace(/,/g, '').slice(0, 20)}_${stamp()}`,
  batch_no: () => `QA_B${randInt(1000, 9999)}`,
  hsn: () => pick(['3004', '3003', '2106', '8471', '9018']),
  gstin: () => `07${letters(5)}${digits(4)}${letters(1)}1Z5`,
  invalid_gstin: () => '07ABCDE1234F1Z',
  mobile: () => `9${digits(9)}`,
  qty: () => String(randInt(1, 20)),
  rate: () => String(Math.round((10 + Math.random() * 1990) * 100) / 100),
  gst_rate: () => String(pick([0, 5, 12, 18, 28])),
  unregistered_user: () => `qa.no.account.${Math.floor(Date.now() / 1000) % 100000}@margbooks-qa.invalid`,
  today: () => dmy(today()),
};

// ---------------------------------------------------------------- render (SR:177)

const PLACEHOLDER = /\{\{(\w+)\}\}/g;
const CTXREF = /\{ctx\.(\w+)([+-]\d+)?\}/g;
const DATEREF = /\{today([+-]\d+)?\}/g;
const MONTHREF = /\{(month_start|month)\}/g;

/** Thousands separators, as Python's "{:,}". */
const commas = (s: string) => {
  const [i, f] = s.split('.');
  const neg = i.startsWith('-');
  const body = (neg ? i.slice(1) : i).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (neg ? '-' : '') + body + (f !== undefined ? '.' + f : '');
};

/** step_runner._ctx_ref: {ctx.x} or {ctx.x+N} keeping zero padding / decimals / commas. */
function ctxRef(vars: Record<string, unknown>, name: string, off: string | undefined): string {
  let v = String(vars[name] ?? '');
  if (!off) return v;
  const hadCommas = v.includes(',');
  const nums = [...v.replace(/,/g, '').matchAll(/\d+(?:\.\d+)?/g)];
  if (!nums.length) {
    if (!v.trim()) return String(parseInt(off, 10)); // empty balance = 0
    throw new StepFailed(`{ctx.${name}${off}}: ${JSON.stringify(v)} has no number`);
  }
  v = v.replace(/,/g, '');
  const last = nums[nums.length - 1];
  const d = last[0];
  const delta = parseInt(off, 10);
  let n: string;
  if (d.includes('.')) {
    const dec = d.split('.')[1].length;
    n = (parseFloat(d) + delta).toFixed(dec);
    if (hadCommas) n = commas(n);
  } else {
    n = String(parseInt(d, 10) + delta);
    if (d.startsWith('0') && d.length > 1) n = n.padStart(d.length, '0'); // "0000012" -> "0000013"
    else if (hadCommas) n = commas(n);
  }
  return v.slice(0, last.index!) + n + v.slice(last.index! + d.length);
}

/** step_runner.render: non-strings are returned unchanged. `vars` is the test's ctx.vars ({now} is kept in _now). */
export function render<T>(value: T, vars: Record<string, unknown>): T | string {
  if (typeof value !== 'string') return value;
  // QUIRK (kept): an unknown {{name}} renders as the text "None"
  let out = value.replace(PLACEHOLDER, (_, n: string) => (GENERATORS[n] ? GENERATORS[n]() : 'None'));
  out = out.replace(CTXREF, (_, n: string, off?: string) => ctxRef(vars, n, off));
  out = out.replace(DATEREF, (_, off?: string) => dmy(today(parseInt(off ?? '0', 10))));
  out = out.replace(MONTHREF, (_, k: string) => {
    const d = today();
    return k === 'month_start' ? `01-${pad(d.getMonth() + 1)}-${d.getFullYear()}` : MONTHS[d.getMonth()];
  });
  if (out.includes('{now}')) {
    if (vars._now === undefined) {
      const d = new Date();
      vars._now = `${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
    }
    out = out.split('{now}').join(String(vars._now));
  }
  return out;
}

// ---------------------------------------------------------------- date rebasing at run time (TE:413)

/** Steps whose typed dates are moved (test_env._INPUT_ACTIONS). */
export const INPUT_ACTIONS = new Set(['fill', 'type', 'select', 'set_value', 'press_sequentially', 'fill_date']);
/** A target that looks like a report period box (test_env._REPORT_DATE). */
export const REPORT_DATE = /from|todate|to_date|txtto|period|start|end/i;

const DMY = /(?<!\d)(\d{2})([-/])(\d{2})\2(\d{4})(?!\d)/g;
const YMD = /(?<!\d)(\d{4})-(\d{2})-(\d{2})(?!\d)/g;

/**
 * test_env.rebase_dates for ONE string of one step, at run time: a fixed date within ±60 days of the day the case
 * was verified moves by (today - that day). The converter ran prepare_steps with today = the verification day, so
 * nothing was moved at generation time; the move happens here, every run.
 * Not for fixedDate steps, and (in a case that creates no data) not for report period targets.
 */
export function rebaseDates(s: string, verifiedOn: string | undefined, windowDays = 60): string {
  const vday = parseDay(verifiedOn);
  if (!vday || typeof s !== 'string' || !(s.includes('-') || s.includes('/'))) return s;
  const now = today();
  const shift = dayDiff(now, vday);
  if (shift === 0) return s;
  const move = (d: Date | null, fmt: (n: Date) => string, orig: string) => {
    if (!d) return orig;
    if (Math.abs(dayDiff(d, vday)) > windowDays) return orig;
    return fmt(new Date(d.getFullYear(), d.getMonth(), d.getDate() + shift));
  };
  let out = s.replace(DMY, (all, dd: string, sep: string, mm: string, yy: string) =>
    move(valid(+yy, +mm, +dd), (n) => `${pad(n.getDate())}${sep}${pad(n.getMonth() + 1)}${sep}${n.getFullYear()}`, all));
  out = out.replace(YMD, (all, yy: string, mm: string, dd: string) =>
    move(valid(+yy, +mm, +dd), (n) => `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`, all));
  return out;
}
