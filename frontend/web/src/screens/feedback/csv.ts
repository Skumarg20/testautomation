/* A CSV file made in the page and downloaded (old page: fbCsv, dailyCsv). Excel-friendly: BOM + CRLF, every cell quoted. */
export function downloadCsv(rows: unknown[][], name: string) {
  const q = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const blob = new Blob(['﻿' + rows.map((r) => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
