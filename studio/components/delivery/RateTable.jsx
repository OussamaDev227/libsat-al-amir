import { useEffect, useState } from 'react'
import { Badge, Box, Button, Card, Checkbox, Flex, Stack, Switch, Text, TextArea, TextInput } from '@sanity/ui'
import { CommentIcon } from '@sanity/icons/Comment'
import styled from 'styled-components'
import { MAX_DELIVERY_PRICE, isValidPrice } from '../../../shared/delivery.js'
import { findWilaya, formatWilayaCode } from '../../../shared/wilayas.js'
import { formatDate, parseAmount, rowState } from './helpers.js'

// Container queries: a real table when the pane is wide, stacked cards when it
// is narrow (mobile, or the Studio pane split in two).
const Root = styled.div`
  container-type: inline-size;
`

const Grid = styled.div`
  display: grid;
  gap: 10px 12px;
  align-items: center;
  grid-template-columns: auto minmax(0, 1fr) auto auto;
  grid-template-areas:
    'sel name active more'
    'home home home home'
    'desk desk desk desk'
    'extra extra extra extra';
  @container (min-width: 760px) {
    grid-template-columns: 24px minmax(150px, 1.3fr) minmax(190px, 1fr) minmax(190px, 1fr) 96px 40px;
    grid-template-areas:
      'sel name home desk active more'
      'extra extra extra extra extra extra';
  }
`

const Head = styled(Grid)`
  display: none;
  @container (min-width: 760px) {
    display: grid;
  }
`

const Area = styled.div`
  grid-area: ${(p) => p.$area};
  min-width: 0;
`

const MethodLabel = styled.span`
  display: inline-block;
  min-width: 3.5em;
  @container (min-width: 760px) {
    display: none;
  }
`

function PriceInput({ value, onCommit, disabled, readOnly, label, invalid }) {
  const [text, setText] = useState(value ?? '')
  // Follow external changes (bulk edits, undo, another editor).
  useEffect(() => setText(value ?? ''), [value])
  const n = text === '' ? null : Number(text)
  const tooHigh = n !== null && !isValidPrice(n)
  return (
    <TextInput
      aria-label={label}
      value={String(text)}
      inputMode="numeric"
      readOnly={readOnly}
      fontSize={1}
      padding={2}
      customValidity={tooHigh ? `الحد الأقصى ${MAX_DELIVERY_PRICE}` : invalid ? 'أدخل السعر' : undefined}
      style={{ textAlign: 'left', direction: 'ltr', opacity: disabled ? 0.6 : 1 }}
      placeholder="—"
      onChange={(e) => {
        const t = parseAmount(e.currentTarget.value)
        setText(t)
        if (t === '') onCommit(null)
        else if (isValidPrice(Number(t))) onCommit(Number(t))
      }}
    />
  )
}

function MethodCell({ row, method, onPatch, readOnly, problem }) {
  const enabledField = method === 'home' ? 'homeEnabled' : 'deskEnabled'
  const priceField = method === 'home' ? 'homePrice' : 'deskPrice'
  const name = method === 'home' ? 'المنزل' : 'المكتب'
  const enabled = row[enabledField] === true
  return (
    <Flex align="center" gap={2}>
      <Text size={1} muted>
        <MethodLabel>{name}</MethodLabel>
      </Text>
      <Switch
        checked={enabled}
        readOnly={readOnly}
        aria-label={`تفعيل التوصيل إلى ${name} في ${row.wilayaName}`}
        onChange={() => onPatch(enabledField, !enabled)}
      />
      <Box flex={1} style={{ maxWidth: 120 }}>
        <PriceInput
          value={row[priceField]}
          label={`سعر التوصيل إلى ${name} في ${row.wilayaName} بالدينار`}
          disabled={!enabled || row.active !== true}
          readOnly={readOnly}
          invalid={!!problem}
          onCommit={(v) => onPatch(priceField, v)}
        />
      </Box>
      <Text size={1} muted>
        د.ج
      </Text>
    </Flex>
  )
}

export function RateRow({ row, selected, onSelect, onPatch, problems = [], readOnly }) {
  const [open, setOpen] = useState(false)
  const state = rowState(row)
  const w = findWilaya(row.wilayaCode)
  const parent = w?.parent ? findWilaya(w.parent) : null
  const priceProblem = (field) => problems.find((p) => p.path?.[1] === field)
  const hasNote = String(row.notes || '').trim().length > 0

  return (
    <Card paddingY={3} paddingX={2} borderBottom tone={selected ? 'primary' : problems.length ? 'critical' : 'default'}>
      <Grid>
        <Area $area="sel">
          <Checkbox checked={selected} onChange={() => onSelect(row.wilayaCode)} aria-label={`تحديد ولاية ${row.wilayaName}`} />
        </Area>
        <Area $area="name">
          <Stack gap={2}>
            <Flex align="center" gap={2} wrap="wrap">
              <Text size={1} muted style={{ fontVariantNumeric: 'tabular-nums' }}>
                {formatWilayaCode(row.wilayaCode)}
              </Text>
              <Text size={2} weight="semibold">
                {row.wilayaName}
              </Text>
              <Badge tone={state.available ? 'positive' : row.active ? 'caution' : 'default'} fontSize={0}>
                {state.label}
              </Badge>
            </Flex>
            {parent && (
              <Text size={0} muted>
                ولاية جديدة، كانت تابعة لـ {formatWilayaCode(parent.code)} {parent.name}
              </Text>
            )}
          </Stack>
        </Area>
        <Area $area="home">
          <MethodCell row={row} method="home" onPatch={onPatch} readOnly={readOnly} problem={priceProblem('homePrice')} />
        </Area>
        <Area $area="desk">
          <MethodCell row={row} method="desk" onPatch={onPatch} readOnly={readOnly} problem={priceProblem('deskPrice')} />
        </Area>
        <Area $area="active">
          <Flex align="center" gap={2}>
            <Switch
              checked={row.active === true}
              readOnly={readOnly}
              aria-label={`تفعيل التوصيل إلى ولاية ${row.wilayaName}`}
              onChange={() => onPatch('active', row.active !== true)}
            />
            <Text size={1} muted>
              {row.active ? 'مفعّلة' : 'معطّلة'}
            </Text>
          </Flex>
        </Area>
        <Area $area="more">
          <Button
            mode={hasNote ? 'ghost' : 'bleed'}
            tone={hasNote ? 'primary' : 'default'}
            icon={CommentIcon}
            padding={2}
            aria-expanded={open}
            title={hasNote ? 'عرض الملاحظة' : 'إضافة ملاحظة'}
            aria-label={`ملاحظة التوصيل لولاية ${row.wilayaName}`}
            onClick={() => setOpen((o) => !o)}
          />
        </Area>
        {(open || problems.length > 0) && (
          <Area $area="extra">
            <Stack gap={3}>
              {problems.map((p, i) => (
                <Card key={i} tone="critical" padding={2} radius={2} border>
                  <Text size={1}>{p.message}</Text>
                </Card>
              ))}
              {open && (
                <Stack gap={2}>
                  <Text size={1} weight="medium">
                    ملاحظة للزبون (تظهر عند اختيار {row.wilayaName})
                  </Text>
                  <TextArea
                    rows={2}
                    fontSize={1}
                    value={row.notes || ''}
                    readOnly={readOnly}
                    maxLength={200}
                    placeholder="مثال: التوصيل يستغرق من 3 إلى 5 أيام."
                    onChange={(e) => onPatch('notes', e.currentTarget.value || null)}
                  />
                  {row.updatedAt && (
                    <Text size={0} muted>
                      آخر تعديل: {formatDate(row.updatedAt)}
                    </Text>
                  )}
                </Stack>
              )}
            </Stack>
          </Area>
        )}
      </Grid>
    </Card>
  )
}

export function RateTable({ rows, selected, onSelect, onPatch, problemsByKey, readOnly }) {
  return (
    <Root>
      <Card radius={2} border overflow="hidden">
        <Card paddingY={2} paddingX={2} tone="transparent" borderBottom>
          <Head>
            <Area $area="sel" />
            <Area $area="name">
              <Text size={1} weight="semibold">الولاية</Text>
            </Area>
            <Area $area="home">
              <Text size={1} weight="semibold">التوصيل إلى المنزل</Text>
            </Area>
            <Area $area="desk">
              <Text size={1} weight="semibold">التوصيل إلى المكتب</Text>
            </Area>
            <Area $area="active">
              <Text size={1} weight="semibold">التوصيل للولاية</Text>
            </Area>
            <Area $area="more" />
          </Head>
        </Card>
        {rows.map((row) => (
          <RateRow
            key={row._key}
            row={row}
            selected={selected.has(row.wilayaCode)}
            onSelect={onSelect}
            onPatch={(field, value) => onPatch(row, field, value)}
            problems={problemsByKey.get(row._key)}
            readOnly={readOnly}
          />
        ))}
      </Card>
    </Root>
  )
}
