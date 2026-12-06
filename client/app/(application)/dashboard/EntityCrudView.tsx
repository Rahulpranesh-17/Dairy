'use client'

import { Fragment, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Activity, ChevronDown, ChevronUp, Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { getDateKey, getTodayDateKey } from './date-utils'
import type { DirectoryColumn, DirectoryRow } from './DirectoryView'

export type CrudOption = { label: string; value: string }
export type DirectoryFilter = {
  key: string
  label: string
  valuePath: string
  labelPath?: string
  options?: CrudOption[]
}

type OrderItemInput = { milkType: string; deliverySession: string; quantity: string }
const milkTypes = ['COW', 'BUFFALO', 'PANNER', 'COW_CURD', 'BUFFALO_CURD', 'GHEE']
const deliverySessions = ['MORNING', 'EVENING', 'BOTH']
export type CrudField = {
  name: string
  label: string
  type: 'text' | 'number' | 'password' | 'select' | 'orderItems'
  required?: boolean
  maxLength?: number
  minLength?: number
  placeholder?: string
  valuePath?: string
  defaultValue?: string
  options?: CrudOption[]
  optionsKey?: string
  attachRecordAs?: string
  emptyLabel?: string
  emptyOnEdit?: boolean
}

type ValueBinding =
  | { kind: 'field'; field: string; number?: boolean; json?: boolean; emptyIsNull?: boolean }
  | { kind: 'record'; path: string }
  | { kind: 'literal'; value: string | number | boolean }

type VariableBinding = ValueBinding | { kind: 'object'; fields: Record<string, ValueBinding> }

export type MutationSpec = {
  label?: string
  document: string
  resultKey: string
  variables: Record<string, VariableBinding>
  fields: CrudField[]
}

export type StatusMutationSpec = {
  document: string
  resultKey: string
  variables: Record<string, VariableBinding>
  fieldPath: string
  inputField: string
  options: CrudOption[]
  displayValueMap?: Record<string, string>
  displayInColumn?: boolean
  removeOnStatusValues?: string[]
}

export type DeleteMutationSpec = {
  document: string
  resultKey: string
  variables: Record<string, ValueBinding>
}

export type CrudConfig = {
  create?: MutationSpec[]
  update?: MutationSpec
  delete?: DeleteMutationSpec
  statusMutation?: StatusMutationSpec
  manualStatusLabel?: string
  createBlockedMessage?: string
  updateBlockedMessage?: string
  note?: string
}

function getPath(value: unknown, path: string): unknown {
  return path.split('.').reduce<unknown>((current, key) => {
    if (current && typeof current === 'object') return (current as Record<string, unknown>)[key]
    return undefined
  }, value)
}

function formatValue(value: unknown) {
  if (value === null || value === undefined || value === '') return '--'
  if (Array.isArray(value)) return `${value.length} ${value.length === 1 ? 'item' : 'items'}`
  if (typeof value === 'object')
    return Object.values(value as Record<string, unknown>)
      .filter(Boolean)
      .join(' ')
  if (typeof value === 'string') {
    const date = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)
    if (date) return `${date[1]}-${date[2]}-${date[3]}`
  }
  if (typeof value === 'string' && /^[A-Z_]+$/.test(value)) return value.toLowerCase().replaceAll('_', ' ')
  return String(value)
}

function resolveValue(binding: ValueBinding, record: DirectoryRow | null, formData: FormData): unknown {
  if (binding.kind === 'literal') return binding.value
  if (binding.kind === 'record') return getPath(record, binding.path)
  const raw = binding.kind === 'field' ? formData.get(binding.field) : null
  if (binding.kind === 'field' && binding.json) {
    const json = String(raw ?? '')
    return JSON.parse(json) as unknown
  }
  if (binding.kind === 'field' && binding.emptyIsNull && raw === '') return null
  return binding.number ? Number(raw) : raw
}

function resolveVariables(bindings: Record<string, VariableBinding>, record: DirectoryRow | null, formData: FormData) {
  return Object.fromEntries(
    Object.entries(bindings).map(([name, binding]) => {
      if (binding.kind === 'object') {
        return [
          name,
          Object.fromEntries(
            Object.entries(binding.fields).map(([key, value]) => [key, resolveValue(value, record, formData)])
          )
        ]
      }
      return [name, resolveValue(binding, record, formData)]
    })
  )
}

function getStatusValue(record: DirectoryRow, mutation: StatusMutationSpec) {
  const value = String(getPath(record, mutation.fieldPath) ?? '')
  return mutation.displayValueMap?.[value] ?? value
}

export default function EntityCrudView({
  title,
  eyebrow,
  description,
  resource,
  totalCount: initialCount,
  columns,
  detailListField,
  detailColumns = [],
  filters = [],
  groupByDate = false,
  rows: initialRows,
  error: initialError,
  crud,
  options = {}
}: {
  title: string
  eyebrow: string
  description: string
  resource: string
  totalCount: number
  columns: DirectoryColumn[]
  detailListField?: string
  detailColumns?: DirectoryColumn[]
  filters?: DirectoryFilter[]
  groupByDate?: boolean
  rows: DirectoryRow[]
  error?: string
  crud: CrudConfig
  options?: Record<string, CrudOption[]>
}) {
  const router = useRouter()
  const [rows, setRows] = useState(initialRows)
  const [totalCount, setTotalCount] = useState(initialCount)
  const [search, setSearch] = useState('')
  const [action, setAction] = useState<'create' | 'edit' | null>(null)
  const [manualStatusOpen, setManualStatusOpen] = useState(false)
  const [manualRecordId, setManualRecordId] = useState('')
  const [manualStatus, setManualStatus] = useState('PENDING')
  const [editingRecord, setEditingRecord] = useState<DirectoryRow | null>(null)
  const [deletingRecord, setDeletingRecord] = useState<DirectoryRow | null>(null)
  const [createIndex, setCreateIndex] = useState(0)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set())
  const [activeFilters, setActiveFilters] = useState<Record<string, string>>({})
  const [orderItems, setOrderItems] = useState<OrderItemInput[]>([
    { milkType: milkTypes[0], deliverySession: deliverySessions[0], quantity: '1' }
  ])

  const visibleRows = useMemo(
    () =>
      rows.filter(
        row =>
          columns.some(column => formatValue(getPath(row, column.key)).toLowerCase().includes(search.toLowerCase())) &&
          filters.every(filter => {
            const selected = activeFilters[filter.key]
            return !selected || String(getPath(row, filter.valuePath) ?? '') === selected
          })
      ),
    [activeFilters, columns, filters, rows, search]
  )
  const displayRows = useMemo(() => {
    const indexedRows = visibleRows.map((row, index) => ({ row, serialNumber: index + 1 }))
    if (!groupByDate) return [{ label: null, rows: indexedRows }]

    const todayDate = getTodayDateKey()
    const todayRows = indexedRows.filter(({ row }) => getDateKey(getPath(row, 'createdAt')) === todayDate)
    const otherRows = indexedRows.filter(({ row }) => getDateKey(getPath(row, 'createdAt')) !== todayDate)

    return [
      ...(todayRows.length ? [{ label: "Today's orders", rows: todayRows }] : []),
      ...(otherRows.length ? [{ label: 'Other dates', rows: otherRows }] : [])
    ]
  }, [groupByDate, visibleRows])
  const filterOptions = useMemo(
    () =>
      Object.fromEntries(
        filters.map(filter => {
          if (filter.options) return [filter.key, filter.options]
          const options = new Map<string, string>()
          for (const row of rows) {
            const value = getPath(row, filter.valuePath)
            if (value === null || value === undefined || value === '') continue
            const key = String(value)
            const label = formatValue(filter.labelPath ? getPath(row, filter.labelPath) : value)
            if (!options.has(key)) options.set(key, label)
          }
          return [filter.key, [...options].map(([value, label]) => ({ value, label }))]
        })
      ),
    [filters, rows]
  )
  const activeCreate = crud.create?.[createIndex]
  const activeSpec = action === 'edit' ? crud.update : activeCreate
  const formFields = activeSpec?.fields ?? []
  const canCreate = Boolean(crud.create?.length && !crud.createBlockedMessage)

  async function saveRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!activeSpec) return
    const formElement = event.currentTarget
    const formData = new FormData(formElement)
    if (activeSpec.resultKey === 'createOrder' && orderItems.length === 0) {
      setError('Add at least one product to the order.')
      return
    }
    setPending(true)
    setError('')
    setNotice('')

    try {
      const variables = resolveVariables(activeSpec.variables, editingRecord, formData)
      const response = await fetch('/api/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: activeSpec.document, variables })
      })
      const result = await response.json()
      if (!response.ok || result.errors?.length)
        throw new Error(result.errors?.[0]?.message ?? 'Could not save this record.')

      const savedRecord = result.data[activeSpec.resultKey] as DirectoryRow
      const nextRecord = editingRecord ? { ...editingRecord, ...savedRecord } : { ...savedRecord }
      for (const field of formFields) {
        if (!field.attachRecordAs || !field.optionsKey) continue
        const optionValue = String(formData.get(field.name) ?? '')
        const linkedOption = options[field.optionsKey]?.find(option => option.value === optionValue)
        if (linkedOption) {
          const existing = getPath(nextRecord, field.attachRecordAs)
          nextRecord[field.attachRecordAs] = {
            ...(existing && typeof existing === 'object' ? existing : {}),
            id: linkedOption.value,
            username: linkedOption.label
          }
          nextRecord[`${field.attachRecordAs}Id`] = linkedOption.value
        }
      }

      if (editingRecord) {
        setRows(current => current.map(row => (row.id === editingRecord.id ? nextRecord : row)))
        setNotice('Changes saved.')
      } else {
        setRows(current => [nextRecord, ...current])
        setTotalCount(current => current + 1)
        setNotice('Record created.')
      }
      setAction(null)
      setEditingRecord(null)
      setOrderItems([{ milkType: milkTypes[0], deliverySession: deliverySessions[0], quantity: '1' }])
      formElement.reset()
      router.refresh()
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not save this record.')
    } finally {
      setPending(false)
    }
  }

  async function persistStatus(record: DirectoryRow, value: string) {
    if (!crud.statusMutation) return false
    setPending(true)
    setError('')
    try {
      const formData = new FormData()
      formData.set(crud.statusMutation.inputField, value)
      const response = await fetch('/api/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: crud.statusMutation.document,
          variables: resolveVariables(crud.statusMutation.variables, record, formData)
        })
      })
      const result = await response.json()
      if (!response.ok || result.errors?.length)
        throw new Error(result.errors?.[0]?.message ?? 'Could not update this record status.')
      const changedRecord = result.data[crud.statusMutation.resultKey] as DirectoryRow
      const removeRecord = crud.statusMutation.removeOnStatusValues?.includes(value) ?? false
      setRows(current =>
        removeRecord
          ? current.filter(row => row.id !== record.id)
          : current.map(row => (row.id === record.id ? { ...row, ...changedRecord } : row))
      )
      if (removeRecord) setTotalCount(current => Math.max(0, current - 1))
      setNotice(removeRecord ? 'Shipment marked delivered and moved to Delivered.' : 'Status updated.')
      router.refresh()
      return true
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not update this record status.')
      return false
    } finally {
      setPending(false)
    }
  }

  async function changeStatus(record: DirectoryRow, value: string) {
    await persistStatus(record, value)
  }

  async function deleteRecord() {
    if (!crud.delete || !deletingRecord) return
    const target = deletingRecord
    setPending(true)
    setError('')
    setNotice('')

    try {
      const response = await fetch('/api/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: crud.delete.document,
          variables: resolveVariables(crud.delete.variables, target, new FormData())
        })
      })
      const result = await response.json()
      if (!response.ok || result.errors?.length)
        throw new Error(result.errors?.[0]?.message ?? `Could not delete ${resource}.`)
      if (String(result.data?.[crud.delete.resultKey]) !== String(target.id))
        throw new Error(`The ${resource} deletion could not be confirmed.`)

      setRows(current => current.filter(row => String(row.id) !== String(target.id)))
      setTotalCount(current => Math.max(0, current - 1))
      setDeletingRecord(null)
      setNotice(`${resource[0].toUpperCase()}${resource.slice(1)} deleted.`)
      router.refresh()
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : `Could not delete ${resource}.`)
    } finally {
      setPending(false)
    }
  }

  async function submitManualStatus(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const recordId = manualRecordId.trim()
    if (!recordId) {
      setError('Enter an order ID to update its status.')
      return
    }
    if (await persistStatus({ id: recordId }, manualStatus)) {
      setManualStatusOpen(false)
      setManualRecordId('')
    }
  }

  function openCreate() {
    if (!crud.create?.length) return
    setEditingRecord(null)
    setCreateIndex(0)
    setOrderItems([{ milkType: milkTypes[0], deliverySession: deliverySessions[0], quantity: '1' }])
    setError('')
    setAction('create')
  }

  function openEdit(row: DirectoryRow) {
    setEditingRecord(row)
    setError('')
    setAction('edit')
  }

  return (
    <div className='mx-auto max-w-[1440px] px-5 py-8 md:px-8 md:py-10'>
      <div className='flex flex-col justify-between gap-5 sm:flex-row sm:items-end'>
        <div>
          <p className='text-xs font-semibold tracking-[0.14em] text-[#7d8b80] uppercase'>{eyebrow}</p>
          <h2 className='font-heading mt-2 text-3xl font-semibold tracking-tight text-[#20352a]'>{title}</h2>
          <p className='mt-2 max-w-2xl text-sm leading-6 text-[#7a887e]'>{description}</p>
        </div>
        <div className='flex flex-wrap gap-2'>
          {crud.manualStatusLabel && crud.statusMutation && (
            <Button
              variant='outline'
              onClick={() => {
                setError('')
                setManualStatusOpen(true)
              }}
              className='h-9 rounded-lg border-[#dfe7df] text-xs text-[#536b59]'>
              {crud.manualStatusLabel}
            </Button>
          )}
          <Button
            variant='outline'
            onClick={() => router.refresh()}
            className='h-9 gap-2 rounded-lg border-[#dfe7df] text-xs text-[#536b59]'>
            <Activity className='size-3.5' /> Refresh
          </Button>
          {canCreate ? (
            <Button
              onClick={openCreate}
              className='h-9 gap-2 rounded-lg bg-[#28664b] text-xs text-white hover:bg-[#1f553c]'>
              <Plus className='size-4' /> Add {resource}
            </Button>
          ) : null}
        </div>
      </div>

      <div className='mt-7 flex flex-col gap-4 sm:flex-row'>
        <div className='flex min-h-[72px] flex-1 items-center gap-3 rounded-xl border border-[#e7ece6] bg-white px-4'>
          <div>
            <p className='text-xs text-[#829087]'>Records</p>
            <p className='mt-0.5 text-xl font-semibold text-[#263a2f] tabular-nums'>{totalCount.toLocaleString()}</p>
          </div>
        </div>
        <div className='relative flex flex-1 items-center sm:max-w-sm'>
          <Search className='pointer-events-none absolute start-3.5 size-4 text-[#94a097]' />
          <Input
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder={`Search ${resource}`}
            aria-label={`Search ${resource}`}
            className='h-11 rounded-xl border-[#e2e9e1] bg-white ps-10 text-sm'
          />
        </div>
      </div>

      {filters.length > 0 && (
        <div className='mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-[#e7ece6] bg-white p-3'>
          {filters.map(filter => (
            <label
              key={filter.key}
              className='flex items-center gap-2 text-xs text-[#718076]'>
              <span>{filter.label}</span>
              <select
                aria-label={`Filter by ${filter.label.toLowerCase()}`}
                value={activeFilters[filter.key] ?? ''}
                onChange={event => setActiveFilters(current => ({ ...current, [filter.key]: event.target.value }))}
                className='h-9 min-w-32 rounded-lg border border-[#e2e9e1] bg-white px-2 text-xs text-[#526257]'>
                <option value=''>All</option>
                {filterOptions[filter.key]?.map(option => (
                  <option
                    key={option.value}
                    value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          ))}
          {Object.values(activeFilters).some(Boolean) && (
            <Button
              type='button'
              variant='ghost'
              size='sm'
              onClick={() => setActiveFilters({})}
              className='h-8 text-xs text-[#49785b]'>
              Clear filters
            </Button>
          )}
          <span className='ms-auto text-xs text-[#89958c]'>
            {visibleRows.length} matching {visibleRows.length === 1 ? 'order' : 'orders'}
          </span>
        </div>
      )}

      {(error || notice) && (
        <p
          role={error ? 'alert' : 'status'}
          className={`mt-4 rounded-lg border px-4 py-3 text-sm ${error ? 'border-[#f1d7cd] bg-[#fff6f2] text-[#a34f39]' : 'border-[#d8e9d9] bg-[#f4faf2] text-[#3e7650]'}`}>
          {error || notice}
        </p>
      )}

      {(crud.createBlockedMessage || crud.updateBlockedMessage || crud.note) && (
        <div className='mt-4 space-y-2'>
          {crud.createBlockedMessage && (
            <p
              role='status'
              className='rounded-lg border border-[#eadfc8] bg-[#fffaf0] px-4 py-3 text-sm leading-6 text-[#866d43]'>
              {crud.createBlockedMessage}
            </p>
          )}
          {crud.updateBlockedMessage && (
            <p
              role='status'
              className='rounded-lg border border-[#eadfc8] bg-[#fffaf0] px-4 py-3 text-sm leading-6 text-[#866d43]'>
              {crud.updateBlockedMessage}
            </p>
          )}
          {crud.note && (
            <p
              role='note'
              className='rounded-lg border border-[#e7ece6] bg-[#f7faf6] px-4 py-3 text-sm leading-6 text-[#64746a]'>
              {crud.note}
            </p>
          )}
        </div>
      )}

      <section className='mt-5 overflow-hidden rounded-xl border border-[#e7ece6] bg-white'>
        {initialError && (
          <p
            role='alert'
            className='border-b border-[#f1d7cd] bg-[#fff6f2] px-4 py-3 text-sm text-[#a34f39]'>
            {initialError}
          </p>
        )}
        <Table>
          <TableHeader className='bg-[#fafbf9]'>
            <TableRow className='border-[#edf0ec] hover:bg-transparent'>
              {columns.map(column => (
                <TableHead
                  key={column.key}
                  className='h-11 px-5 text-[11px] font-semibold tracking-wide text-[#88958b] uppercase'>
                  {column.label}
                </TableHead>
              ))}
              {((crud.update && !crud.updateBlockedMessage) ||
                (crud.statusMutation && !crud.statusMutation.displayInColumn) ||
                crud.delete) && (
                <TableHead className='h-11 px-5 text-end text-[11px] font-semibold tracking-wide text-[#88958b] uppercase'>
                  Actions
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {displayRows.map(group => (
              <Fragment key={group.label ?? 'all-orders'}>
                {group.label && (
                  <TableRow className='bg-[#f7faf6] hover:bg-[#f7faf6]'>
                    <TableCell
                      colSpan={
                        columns.length +
                        ((crud.update && !crud.updateBlockedMessage) ||
                        (crud.statusMutation && !crud.statusMutation.displayInColumn) ||
                        crud.delete
                          ? 1
                          : 0)
                      }
                      className='px-5 py-3 text-xs font-semibold tracking-wide text-[#526b57] uppercase'>
                      {group.label}
                    </TableCell>
                  </TableRow>
                )}
                {group.rows.map(({ row, serialNumber }) => {
                  const rowId = String(row.id ?? serialNumber)
                  const isExpanded = expandedRows.has(rowId)
                  const detailItems = detailListField ? getPath(row, detailListField) : undefined
                  const itemRows = Array.isArray(detailItems)
                    ? detailItems.filter((item): item is DirectoryRow =>
                        Boolean(item && typeof item === 'object' && !Array.isArray(item))
                      )
                    : []

                  return (
                    <Fragment key={rowId}>
                      <TableRow className='border-[#f0f2ef]'>
                        {columns.map(column => {
                          const rawValue = column.key === 'serialNumber' ? serialNumber : getPath(row, column.key)
                          const value = formatValue(rawValue)
                          const isStatus = /status/i.test(column.key)
                          return (
                            <TableCell
                              key={column.key}
                              className='px-5 py-3.5 text-xs text-[#627168] capitalize'>
                              {column.key === 'serialNumber' && detailListField ? (
                                <div className='flex flex-col items-start gap-1'>
                                  <span className='font-mono text-[11px] text-[#526257]'>{serialNumber}</span>
                                  <Button
                                    variant='ghost'
                                    size='sm'
                                    aria-expanded={isExpanded}
                                    aria-label={`${isExpanded ? 'Hide' : 'View'} items for order ${serialNumber}`}
                                    onClick={() =>
                                      setExpandedRows(current => {
                                        const next = new Set(current)
                                        if (next.has(rowId)) next.delete(rowId)
                                        else next.add(rowId)
                                        return next
                                      })
                                    }
                                    className='h-6 gap-1 px-1 text-[10px] text-[#49785b]'>
                                    {isExpanded ? <ChevronUp className='size-3' /> : <ChevronDown className='size-3' />}
                                    {isExpanded ? 'Hide details' : 'View details'}
                                  </Button>
                                </div>
                              ) : crud.statusMutation?.displayInColumn &&
                                column.key === crud.statusMutation.fieldPath ? (
                                <select
                                  aria-label={`Change ${resource} status for ${String(getPath(row, 'username') ?? 'record')}`}
                                  value={getStatusValue(row, crud.statusMutation)}
                                  disabled={pending}
                                  onChange={event => changeStatus(row, event.target.value)}
                                  className='h-8 min-w-28 rounded-md border border-[#e2e9e1] bg-white px-2 text-xs text-[#526257] capitalize outline-none focus-visible:ring-2 focus-visible:ring-[#75a184]'>
                                  {!crud.statusMutation.options.some(
                                    option => option.value === String(rawValue ?? '')
                                  ) && (
                                    <option
                                      value={String(rawValue ?? '')}
                                      disabled>
                                      {formatValue(rawValue)}
                                    </option>
                                  )}
                                  {crud.statusMutation.options.map(option => (
                                    <option
                                      key={option.value}
                                      value={option.value}>
                                      {option.label}
                                    </option>
                                  ))}
                                </select>
                              ) : isStatus ? (
                                <span
                                  className={`inline-flex items-center gap-1.5 font-medium ${value === 'active' || value === 'delivered' || value === 'paid' ? 'text-[#4d855a]' : value === 'suspend' || value === 'pending' ? 'text-[#b27646]' : 'text-[#748178]'}`}>
                                  <span
                                    className={`size-1.5 rounded-full ${value === 'active' || value === 'delivered' || value === 'paid' ? 'bg-[#68a575]' : value === 'suspend' || value === 'pending' ? 'bg-[#d28b5e]' : 'bg-[#aab2ab]'}`}
                                  />
                                  {value}
                                </span>
                              ) : column.key === 'deliveredTo.username' && rawValue == null ? (
                                <span className='text-[#8a938b]'>Customer no longer available</span>
                              ) : (
                                value
                              )}
                            </TableCell>
                          )
                        })}
                        {((crud.update && !crud.updateBlockedMessage) ||
                          (crud.statusMutation && !crud.statusMutation.displayInColumn) ||
                          crud.delete) && (
                          <TableCell className='px-5 text-end'>
                            <div className='inline-flex items-center gap-1'>
                              {crud.update && !crud.updateBlockedMessage && (
                                <Button
                                  variant='ghost'
                                  size='icon-sm'
                                  title={`Edit ${resource}`}
                                  aria-label={`Edit ${resource}`}
                                  onClick={() => openEdit(row)}>
                                  <Pencil className='size-3.5' />
                                </Button>
                              )}
                              {crud.statusMutation && !crud.statusMutation.displayInColumn && (
                                <select
                                  aria-label={`Change ${resource} status`}
                                  value={getStatusValue(row, crud.statusMutation)}
                                  disabled={pending}
                                  onChange={event => changeStatus(row, event.target.value)}
                                  className='h-8 max-w-36 rounded-md border border-[#e2e9e1] bg-white px-2 text-xs text-[#526257] capitalize outline-none focus-visible:ring-2 focus-visible:ring-[#75a184]'>
                                  {crud.statusMutation.options.map(option => (
                                    <option
                                      key={option.value}
                                      value={option.value}>
                                      {option.label}
                                    </option>
                                  ))}
                                </select>
                              )}
                              {crud.delete && (
                                <Button
                                  variant='ghost'
                                  size='icon-sm'
                                  title={`Delete ${resource}`}
                                  aria-label={`Delete ${String(getPath(row, 'username') ?? resource)}`}
                                  disabled={pending}
                                  onClick={() => {
                                    setError('')
                                    setDeletingRecord(row)
                                  }}>
                                  <Trash2 className='size-3.5 text-[#a34f39]' />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        )}
                      </TableRow>
                      {isExpanded && detailListField && (
                        <TableRow className='border-[#edf0ec] bg-[#f8faf7] hover:bg-[#f8faf7]'>
                          <TableCell
                            colSpan={
                              columns.length +
                              (crud.update ||
                              (crud.statusMutation && !crud.statusMutation.displayInColumn) ||
                              crud.delete
                                ? 1
                                : 0)
                            }
                            className='px-5 py-4'>
                            <div className='mb-3 flex flex-wrap gap-x-8 gap-y-2 text-xs text-[#68786d]'>
                              <span>
                                <strong className='font-medium text-[#43564a]'>Customer:</strong>{' '}
                                {getPath(row, 'deliveredTo.username')
                                  ? formatValue(getPath(row, 'deliveredTo.username'))
                                  : 'Customer no longer available'}
                                {getPath(row, 'deliveredTo.contactNumber')
                                  ? ` · ${String(getPath(row, 'deliveredTo.contactNumber'))}`
                                  : ''}
                              </span>
                              <span>
                                <strong className='font-medium text-[#43564a]'>Vendor:</strong>{' '}
                                {formatValue(getPath(row, 'deliveredBy.username'))}
                              </span>
                            </div>
                            {itemRows.length ? (
                              <div className='grid gap-2 sm:grid-cols-2 xl:grid-cols-3'>
                                {itemRows.map((item, itemIndex) => (
                                  <div
                                    key={String(item.id ?? itemIndex)}
                                    className='rounded-lg border border-[#e6ece4] bg-white p-3'>
                                    <p className='mb-2 text-xs font-semibold text-[#344b3c]'>
                                      {formatValue(getPath(item, detailColumns[0]?.key ?? 'milkType'))}
                                    </p>
                                    <dl className='grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px] text-[#758278]'>
                                      {detailColumns.slice(1).map(detailColumn => (
                                        <Fragment key={detailColumn.key}>
                                          <dt>{detailColumn.label}</dt>
                                          <dd className='text-right font-medium text-[#526257]'>
                                            {formatValue(getPath(item, detailColumn.key))}
                                          </dd>
                                        </Fragment>
                                      ))}
                                    </dl>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className='text-xs text-[#829087]'>No delivery items were saved for this order.</p>
                            )}
                          </TableCell>
                        </TableRow>
                      )}
                    </Fragment>
                  )
                })}
              </Fragment>
            ))}
            {!visibleRows.length && (
              <TableRow>
                <TableCell
                  colSpan={
                    columns.length +
                    (crud.update || (crud.statusMutation && !crud.statusMutation.displayInColumn) || crud.delete
                      ? 1
                      : 0)
                  }
                  className='h-40 text-center text-sm text-[#869188]'>
                  <div className='flex flex-col items-center gap-3'>
                    <span>
                      {initialError
                        ? 'Records could not be loaded.'
                        : search
                          ? 'No matching records.'
                          : 'No records yet.'}
                    </span>
                    {canCreate && !initialError && !search && (
                      <Button
                        size='sm'
                        onClick={openCreate}
                        className='rounded-lg bg-[#28664b] text-white hover:bg-[#1f553c]'>
                        <Plus className='size-3.5' /> Add {resource}
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        <div className='border-t border-[#edf0ec] px-5 py-3 text-xs text-[#89958c]'>
          Showing {visibleRows.length} of {totalCount.toLocaleString()} records
        </div>
      </section>

      {action && activeSpec && (
        <div
          className='fixed inset-0 z-50 grid place-items-center bg-[#14251d]/35 p-4'
          onMouseDown={event => {
            if (event.target === event.currentTarget) {
              setAction(null)
              setEditingRecord(null)
            }
          }}>
          <section
            role='dialog'
            aria-modal='true'
            aria-labelledby='record-dialog-title'
            className='max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white shadow-xl'>
            <div className='flex items-start justify-between border-b border-[#edf0ec] px-6 py-5'>
              <div>
                <h3
                  id='record-dialog-title'
                  className='font-heading text-lg font-semibold text-[#263b2f]'>
                  {action === 'edit' ? `Edit ${resource}` : `Add ${resource}`}
                </h3>
                <p className='mt-1 text-xs text-[#849188]'>Enter the details for this record.</p>
              </div>
              <Button
                variant='ghost'
                size='icon-sm'
                aria-label='Close dialog'
                onClick={() => {
                  setAction(null)
                  setEditingRecord(null)
                }}>
                <X className='size-4' />
              </Button>
            </div>
            <form
              onSubmit={saveRecord}
              className='space-y-4 px-6 py-5'>
              {action === 'create' && (crud.create?.length ?? 0) > 1 && (
                <label className='block space-y-1.5 text-xs font-medium text-[#46594b]'>
                  Record type
                  <select
                    value={createIndex}
                    onChange={event => setCreateIndex(Number(event.target.value))}
                    className='h-10 w-full rounded-lg border border-[#dce5da] bg-white px-3 text-sm'>
                    {crud.create?.map((spec, index) => (
                      <option
                        key={spec.resultKey}
                        value={index}>
                        {spec.label}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {formFields.map(field => {
                const currentValue =
                  field.emptyOnEdit && editingRecord
                    ? ''
                    : field.valuePath
                      ? getPath(editingRecord, field.valuePath)
                      : field.defaultValue
                const defaultValue =
                  currentValue === null || currentValue === undefined ? undefined : String(currentValue)
                const fieldOptions = field.options ?? (field.optionsKey ? options[field.optionsKey] : undefined) ?? []
                if (field.type === 'orderItems') {
                  return (
                    <fieldset
                      key={field.name}
                      className='space-y-3 rounded-lg border border-[#e7ece6] p-3'>
                      <div className='flex items-center justify-between gap-3'>
                        <legend className='text-xs font-semibold text-[#344b3c]'>{field.label}</legend>
                        <Button
                          type='button'
                          variant='outline'
                          size='sm'
                          onClick={() =>
                            setOrderItems(current => [
                              ...current,
                              { milkType: milkTypes[0], deliverySession: deliverySessions[0], quantity: '1' }
                            ])
                          }
                          className='h-8 gap-1 rounded-lg text-xs'>
                          <Plus className='size-3' /> Add item
                        </Button>
                      </div>
                      <input
                        type='hidden'
                        name={field.name}
                        value={JSON.stringify(orderItems.map(item => ({ ...item, quantity: Number(item.quantity) })))}
                        readOnly
                      />
                      {orderItems.map((item, index) => (
                        <div
                          key={index}
                          className='grid gap-2 rounded-lg bg-[#f8faf7] p-3 sm:grid-cols-[1.2fr_1fr_0.8fr_auto] sm:items-end'>
                          <label className='space-y-1 text-[11px] font-medium text-[#64746a]'>
                            Product
                            <select
                              value={item.milkType}
                              onChange={event =>
                                setOrderItems(current =>
                                  current.map((line, lineIndex) =>
                                    lineIndex === index ? { ...line, milkType: event.target.value } : line
                                  )
                                )
                              }
                              className='h-9 w-full rounded-md border border-[#dce5da] bg-white px-2 text-xs'>
                              {milkTypes.map(milkType => (
                                <option
                                  key={milkType}
                                  value={milkType}>
                                  {formatValue(milkType)}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className='space-y-1 text-[11px] font-medium text-[#64746a]'>
                            Delivery
                            <select
                              value={item.deliverySession}
                              onChange={event =>
                                setOrderItems(current =>
                                  current.map((line, lineIndex) =>
                                    lineIndex === index ? { ...line, deliverySession: event.target.value } : line
                                  )
                                )
                              }
                              className='h-9 w-full rounded-md border border-[#dce5da] bg-white px-2 text-xs'>
                              {deliverySessions.map(session => (
                                <option
                                  key={session}
                                  value={session}>
                                  {formatValue(session)}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className='space-y-1 text-[11px] font-medium text-[#64746a]'>
                            Quantity
                            <Input
                              type='number'
                              min='0.01'
                              step='0.01'
                              required
                              value={item.quantity}
                              onChange={event =>
                                setOrderItems(current =>
                                  current.map((line, lineIndex) =>
                                    lineIndex === index ? { ...line, quantity: event.target.value } : line
                                  )
                                )
                              }
                              className='h-9 bg-white text-xs'
                            />
                          </label>
                          <Button
                            type='button'
                            variant='ghost'
                            size='icon-sm'
                            aria-label={`Remove order item ${index + 1}`}
                            disabled={orderItems.length === 1}
                            onClick={() =>
                              setOrderItems(current => current.filter((_, lineIndex) => lineIndex !== index))
                            }
                            className='text-[#a34f39]'>
                            <Trash2 className='size-3.5' />
                          </Button>
                        </div>
                      ))}
                      <p className='text-[11px] text-[#849188]'>
                        Unit prices are applied from the current milk price list.
                      </p>
                    </fieldset>
                  )
                }
                return (
                  <label
                    key={field.name}
                    className='block space-y-1.5 text-xs font-medium text-[#46594b]'>
                    {field.label}
                    {field.type === 'select' ? (
                      <select
                        name={field.name}
                        required={field.required !== false}
                        defaultValue={defaultValue ?? (field.emptyLabel ? '' : (fieldOptions[0]?.value ?? ''))}
                        className='h-10 w-full rounded-lg border border-[#dce5da] bg-white px-3 text-sm text-[#34473b] outline-none focus-visible:ring-2 focus-visible:ring-[#75a184]'>
                        {field.emptyLabel && (field.emptyOnEdit ? editingRecord : true) && (
                          <option value=''>{field.emptyLabel}</option>
                        )}
                        {fieldOptions.map(option => (
                          <option
                            key={option.value}
                            value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <Input
                        name={field.name}
                        type={field.type}
                        step={field.type === 'number' ? 'any' : undefined}
                        maxLength={field.maxLength}
                        minLength={field.minLength}
                        required={field.required !== false}
                        defaultValue={defaultValue}
                        placeholder={field.placeholder}
                        className='h-10 rounded-lg text-sm'
                      />
                    )}
                  </label>
                )
              })}
              {error && (
                <p
                  role='alert'
                  className='rounded-lg border border-[#f1d7cd] bg-[#fff6f2] px-3 py-2 text-xs text-[#a34f39]'>
                  {error}
                </p>
              )}
              <div className='flex justify-end gap-2 border-t border-[#edf0ec] pt-4'>
                <Button
                  type='button'
                  variant='outline'
                  onClick={() => {
                    setAction(null)
                    setEditingRecord(null)
                  }}
                  className='rounded-lg'>
                  Cancel
                </Button>
                <Button
                  type='submit'
                  disabled={pending}
                  className='rounded-lg bg-[#28664b] text-white hover:bg-[#1f553c]'>
                  {pending ? 'Saving...' : action === 'edit' ? 'Save changes' : 'Create record'}
                </Button>
              </div>
            </form>
          </section>
        </div>
      )}

      {deletingRecord && crud.delete && (
        <div className='fixed inset-0 z-50 grid place-items-center bg-[#14251d]/35 p-4'>
          <section
            role='alertdialog'
            aria-modal='true'
            aria-labelledby='delete-record-title'
            className='w-full max-w-md rounded-xl bg-white p-6 shadow-xl'>
            <h3
              id='delete-record-title'
              className='font-heading text-lg font-semibold text-[#263b2f]'>
              Delete {resource}?
            </h3>
            <p className='mt-2 text-sm leading-6 text-[#78877c]'>
              This permanently removes {String(getPath(deletingRecord, 'username') ?? 'this record')} and cannot be
              undone.
            </p>
            {error && (
              <p
                role='alert'
                className='mt-4 rounded-lg bg-[#fff6f2] px-3 py-2 text-xs text-[#a34f39]'>
                {error}
              </p>
            )}
            <div className='mt-6 flex justify-end gap-2'>
              <Button
                variant='outline'
                disabled={pending}
                onClick={() => setDeletingRecord(null)}
                className='rounded-lg'>
                Cancel
              </Button>
              <Button
                variant='destructive'
                disabled={pending}
                onClick={deleteRecord}
                className='rounded-lg'>
                {pending ? 'Deleting...' : `Delete ${resource}`}
              </Button>
            </div>
          </section>
        </div>
      )}

      {manualStatusOpen && crud.statusMutation && (
        <div className='fixed inset-0 z-50 grid place-items-center bg-[#14251d]/35 p-4'>
          <section
            role='dialog'
            aria-modal='true'
            aria-labelledby='manual-status-title'
            className='w-full max-w-md rounded-xl bg-white shadow-xl'>
            <div className='border-b border-[#edf0ec] px-6 py-5'>
              <h3
                id='manual-status-title'
                className='font-heading text-lg font-semibold text-[#263b2f]'>
                Change status by order ID
              </h3>
              <p className='mt-1 text-xs leading-5 text-[#849188]'>
                The order list is unavailable. Enter a known order ID to update its status directly.
              </p>
            </div>
            <form
              onSubmit={submitManualStatus}
              className='space-y-4 px-6 py-5'>
              <label className='block space-y-1.5 text-xs font-medium text-[#46594b]'>
                Order ID
                <Input
                  value={manualRecordId}
                  onChange={event => setManualRecordId(event.target.value)}
                  required
                  className='h-10 rounded-lg text-sm'
                  placeholder='Paste the order UUID'
                />
              </label>
              <label className='block space-y-1.5 text-xs font-medium text-[#46594b]'>
                New status
                <select
                  value={manualStatus}
                  onChange={event => setManualStatus(event.target.value)}
                  className='h-10 w-full rounded-lg border border-[#dce5da] bg-white px-3 text-sm text-[#34473b]'>
                  {crud.statusMutation.options.map(option => (
                    <option
                      key={option.value}
                      value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              {error && (
                <p
                  role='alert'
                  className='rounded-lg border border-[#f1d7cd] bg-[#fff6f2] px-3 py-2 text-xs text-[#a34f39]'>
                  {error}
                </p>
              )}
              <div className='flex justify-end gap-2 border-t border-[#edf0ec] pt-4'>
                <Button
                  type='button'
                  variant='outline'
                  onClick={() => setManualStatusOpen(false)}
                  className='rounded-lg'>
                  Cancel
                </Button>
                <Button
                  type='submit'
                  disabled={pending}
                  className='rounded-lg bg-[#28664b] text-white hover:bg-[#1f553c]'>
                  {pending ? 'Updating...' : 'Update status'}
                </Button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}
