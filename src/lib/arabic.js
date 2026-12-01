/** Arabic counting for "piece(s)": 1 قطعة، 2 قطعتان، 3-10 قطع، 11+ قطعة */
export function piecesLabel(n) {
  if (n === 0) return 'لا توجد قطع'
  if (n === 1) return 'قطعة واحدة'
  if (n === 2) return 'قطعتان'
  if (n <= 10) return `${n} قطع`
  return `${n} قطعة`
}

/** Age span sentence for marketing copy: "من سنتين إلى 12 سنة" */
export function ageSpanLabel(span) {
  if (!span) return ''
  const from = span.from === 2 ? 'سنتين' : span.from === 1 ? 'سنة' : `${span.from} سنوات`
  const to = span.to <= 10 ? `${span.to} سنوات` : `${span.to} سنة`
  return `من ${from} إلى ${to}`
}
