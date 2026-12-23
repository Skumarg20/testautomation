/* Pages for long lists (old page: PAGE_SIZES, pageSize, setPageSize, pageOf, pagerHtml). Test cases' own copy
   (the Run screen has its own). Same classes: .pg-info, .pg-nums, .pg-gap, .pg-size. */
export const PAGE_SIZES = [25, 50, 100, 200]

export function pageSize(key: string): number {
  try {
    const n = +(localStorage.getItem('ts.pg.' + key) || 0)
    return PAGE_SIZES.includes(n) ? n : 50
  } catch {
    return 50
  }
}
export function setPageSize(key: string, n: number) {
  try {
    localStorage.setItem('ts.pg.' + key, String(n))
  } catch {
    /* storage blocked */
  }
}
/** one page of a list: [rows of this page, the page actually shown (kept inside 1..pages)] */
export function pageOf<T>(list: T[], page: number, size: number): [T[], number] {
  const pages = Math.max(1, Math.ceil(list.length / size))
  const p = Math.min(Math.max(1, page || 1), pages)
  return [list.slice((p - 1) * size, p * size), p]
}

type Props = { total: number; page: number; size: number; onPage: (p: number) => void; onSize: (n: number) => void }

/** The inside of a .pager box: "Showing a–b of n", page numbers, per-page select. */
export function Pager({ total, page, size, onPage, onSize }: Props) {
  const pages = Math.max(1, Math.ceil(total / size))
  const from = total ? (page - 1) * size + 1 : 0
  const to = Math.min(total, page * size)
  const nums: (number | '…')[] = []
  for (let n = 1; n <= pages; n++) {
    if (n === 1 || n === pages || Math.abs(n - page) <= 1) nums.push(n)
    else if (nums[nums.length - 1] !== '…') nums.push('…')
  }
  return (
    <>
      <span className="pg-info">{`Showing ${from}–${to} of ${total}`}</span>
      {pages > 1 && (
        <span className="pg-nums">
          <button type="button" data-pg={page - 1} disabled={page <= 1} aria-label="Previous page" onClick={() => onPage(page - 1)}>‹ Prev</button>
          {nums.map((n, i) =>
            n === '…' ? (
              <span className="pg-gap" key={'g' + i}>…</span>
            ) : (
              <button type="button" key={n} data-pg={n} className={n === page ? 'on' : ''} aria-current={n === page ? 'page' : undefined} aria-label={`Page ${n}`} onClick={() => onPage(n)}>
                {n}
              </button>
            ),
          )}
          <button type="button" data-pg={page + 1} disabled={page >= pages} aria-label="Next page" onClick={() => onPage(page + 1)}>Next ›</button>
        </span>
      )}
      <label className="pg-size">
        Per page{' '}
        <select data-pgsize="" aria-label="Test cases per page" value={size} onChange={(e) => onSize(+e.target.value)}>
          {PAGE_SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </label>
    </>
  )
}
