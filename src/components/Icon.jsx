// Hairline icon set (1.5px strokes) drawn for this store. Decorative by
// default; pass `label` to expose it to assistive tech.
const PATHS = {
  bag: 'M6 8h12l-1 12H7L6 8Zm3 0V6a3 3 0 0 1 6 0v2',
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13Zm4.6-1.9L20 20',
  menu: 'M4 7h16M4 12h16M4 17h10',
  close: 'M6 6l12 12M18 6 6 18',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  trash: 'M5 7h14M10 7V5h4v2m-7 0 1 13h8l1-13',
  filter: 'M4 6h16M7 12h10M10 18h4',
  check: 'm5 12 5 5 9-10',
  chevron: 'm14 6-6 6 6 6',
  phone: 'M6.6 4h3l1.4 4-2 1.3a10 10 0 0 0 5.7 5.7L16 13l4 1.4v3A2 2 0 0 1 18 19.4 15 15 0 0 1 4.6 6 2 2 0 0 1 6.6 4Z',
  whatsapp: 'M4.5 19.5 5.6 16A8 8 0 1 1 8.4 18.6Zm5-11c-.4 0-1 .5-1 1.4 0 1.2 1 2.6 2.3 3.6s2.6 1.5 3.4 1.2c.6-.2 1-.9.9-1.3l-1.6-.8-.8.8c-.8-.3-1.9-1.2-2.3-2.1l.6-.9-.6-1.7Z',
  ruler: 'M3 16 16 3l5 5L8 21l-5-5Zm4-3 2 2m1-5 2 2m1-5 2 2',
  instagram: 'M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3Zm5 4.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM17 7v.01',
  facebook: 'M14 8h2V4.5h-2.5A3.5 3.5 0 0 0 10 8v2.5H8V14h2v6h3.5v-6H16l.5-3.5h-3V8.5c0-.3.2-.5.5-.5Z',
  tiktok: 'M14 4c.4 2.3 1.9 3.8 4 4v3c-1.5 0-2.9-.5-4-1.3V15a5 5 0 1 1-5-5v3a2 2 0 1 0 2 2V4h3Z',
  alert: 'M12 4 3 20h18L12 4Zm0 6v4m0 3v.01',
}

export default function Icon({ name, size = 22, className = '', label }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  )
}
