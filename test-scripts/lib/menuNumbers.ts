/**
 * Side-menu numbers (31-Dec-2026).
 *
 * MargBooks numbers its side-menu entries by position: a group's toggle is href="#menu-<n>-<random>", an entry
 * under it id="menu-<n>-<k>-<random>", a top-level entry id="menu-<n>-<random>". The scripts were written on books6,
 * where Sale = 2, Purchase = 3, Accounting Trans. = 4 and Reports = 9. Pre-production (premargbooks.com) numbers
 * them Sale = 1, Purchase = 2, Accounting Trans. = 3, Reports = 7 (checked live), so a locator such as
 * starts-with(@href,"#menu-4-") pointed at another group there (TC_ACC_005, run R-dcfff3).
 *
 * Before such a locator is used, each books6 number in it is changed to the number the SAME entry (found by its
 * name) has on this page. Production stays exactly as written:
 *   - when the books6 number is one of the numbers that name has on this page, nothing changes (books6 itself);
 *   - when the side menu cannot be read (no menu on the screen yet), nothing changes;
 *   - numbers the scripts do not use for these four entries are never touched.
 *
 * An entry's name is also read from its hidden label: after a voucher screen MargBooks folds the menu to icons, and
 * then every entry's visible text is empty (TC_ACC_005, run R-cbca1d, step 106).
 */

/** books6 number -> the entry's name (a group toggle's text, or a top-level entry's title). */
export const BOOKS6_MENU: Record<string, string> = { '2': 'Sale', '3': 'Purchase', '4': 'Accounting Trans.', '9': 'Reports' };
const GROUPS = new Set(['Sale', 'Purchase', 'Accounting Trans.']);

/** Every number each of those names has on this page (the browser side; pure, so it can be tested). */
export type MenuLink = { href: string; id: string; text: string; title: string; toggle: boolean; labels?: string[] };

export function readMenuNumbers(links: MenuLink[]): Record<string, string[]> {
  const norm = (s: string) => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const out: Record<string, string[]> = {};
  const add = (name: string, n: string) => {
    (out[name] ||= []).includes(n) || out[name].push(n);
  };
  for (const a of links) {
    for (const name of Object.values(BOOKS6_MENU)) {
      if (GROUPS.has(name)) {
        const m = /^#menu-(\d+)-\d+$/.exec(a.href || '');
        const named = [a.text, ...(a.labels || [])].some((t) => norm(t) === norm(name));
        if (a.toggle && m && named) add(name, m[1]);
      } else {
        const m = /^menu-(\d+)-\d+$/.exec(a.id || '');
        if (m && norm(a.title) === norm(name)) add(name, m[1]);
      }
    }
  }
  return out;
}

/** `sel` with its books6 side-menu numbers changed to this page's (see the top of this file). */
export function renumberMenu(sel: string, here: Record<string, string[]>): string {
  return sel.replace(/(["'#])menu-(\d+)-/g, (all, pre: string, n: string) => {
    const name = BOOKS6_MENU[n];
    const nums = name ? here[name] : undefined;
    if (!nums || !nums.length || nums.includes(n)) return all;
    return `${pre}menu-${nums[0]}-`;
  });
}

/** The links of the side menu, read in the page (passed to page.evaluate). `labels`: the text of each innermost
 *  element of the link, which is there even while the menu is folded to icons (its visible text is then empty). */
export const MENU_LINKS_JS = `(() => Array.from(document.querySelectorAll('a[href^="#menu-"], a[id^="menu-"]')).map((a) => ({
  href: a.getAttribute('href') || '', id: a.id || '', text: (a.innerText || '').trim(), title: a.getAttribute('title') || '',
  toggle: a.classList.contains('dropdown-toggle'),
  labels: Array.from(a.querySelectorAll('*')).filter((e) => !e.children.length && !/^(style|script)$/i.test(e.tagName))
    .map((e) => (e.textContent || '').trim()).filter((t) => t && t.length < 60) })))()`;
