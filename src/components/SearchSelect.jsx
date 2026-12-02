import { useEffect, useId, useMemo, useRef, useState } from 'react'
import Icon from './Icon.jsx'

/**
 * Searchable select (ARIA 1.2 combobox + listbox). Type to filter, arrows to
 * move, Enter to choose, Escape to close. Only values from `options` can be
 * chosen: free text never becomes a value, so the form cannot hold a commune
 * that is not in the list.
 *
 * options: [{ value, label, hint? }]
 * filter(options, query) → options
 */
export default function SearchSelect({
  id,
  name,
  options,
  value,
  onChange,
  filter,
  placeholder,
  disabled = false,
  invalid = false,
  describedBy,
  emptyText = 'لا توجد نتائج.',
}) {
  const listId = `${useId()}-list`
  const selected = options.find((o) => String(o.value) === String(value)) || null
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const listRef = useRef(null)
  const inputRef = useRef(null)

  const results = useMemo(() => (open ? (query.trim() ? filter(options, query) : options) : []), [open, query, options, filter])

  useEffect(() => setActive(0), [query, open])
  useEffect(() => {
    if (!open) return
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active, open])

  const choose = (o) => {
    onChange(o.value)
    setOpen(false)
    setQuery('')
  }

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (!open) setOpen(true)
      else setActive((i) => Math.min(i + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter') {
      if (open && results[active]) {
        e.preventDefault()
        choose(results[active])
      }
    } else if (e.key === 'Escape') {
      if (open) {
        e.preventDefault()
        setOpen(false)
        setQuery('')
      }
    } else if (e.key === 'Tab') {
      setOpen(false)
      setQuery('')
    }
  }

  return (
    <div className="relative">
      <input
        ref={inputRef}
        id={id}
        name={name}
        role="combobox"
        type="text"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && results[active] ? `${listId}-${active}` : undefined}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        disabled={disabled}
        placeholder={selected ? selected.label : placeholder}
        className="field pe-11"
        value={open ? query : selected?.label || ''}
        onChange={(e) => {
          setQuery(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onBlur={() => {
          setOpen(false)
          setQuery('')
        }}
        onKeyDown={onKeyDown}
      />
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        disabled={disabled}
        className="absolute inset-y-0 end-0 grid w-11 place-items-center text-stone disabled:opacity-40"
        onMouseDown={(e) => {
          e.preventDefault()
          if (open) setOpen(false)
          else inputRef.current?.focus()
        }}
      >
        <Icon name="chevron" size={18} className={`transition-transform ${open ? 'rotate-90' : '-rotate-90'}`} />
      </button>
      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label={placeholder}
          className="absolute inset-x-0 top-full z-30 mt-1 max-h-72 overflow-y-auto overscroll-contain border border-line bg-ivory py-1"
        >
          {results.length === 0 && <li className="px-4 py-3 text-sm text-stone">{emptyText}</li>}
          {results.map((o, i) => {
            const isSelected = selected && String(o.value) === String(selected.value)
            return (
              <li
                key={o.value}
                id={`${listId}-${i}`}
                data-index={i}
                role="option"
                aria-selected={isSelected ? 'true' : 'false'}
                className={`flex min-h-11 cursor-pointer items-center justify-between gap-3 px-4 py-2 ${i === active ? 'bg-linen' : ''}`}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(o)}
              >
                <span className={isSelected ? 'font-medium' : ''}>{o.label}</span>
                <span className="flex shrink-0 items-center gap-2 text-sm text-stone">
                  {o.hint}
                  {isSelected && <Icon name="check" size={18} className="text-bronze" />}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
