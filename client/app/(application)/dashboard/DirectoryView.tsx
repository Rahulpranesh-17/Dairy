'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Activity, ClipboardList, MapPin, Milk, Receipt, Repeat2, Search, Shield, Truck, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

export type DirectoryColumn = { key: string; label: string; zeroValue?: string }
export type DirectoryRow = Record<string, unknown>

const icons = {
  admin: Shield,
  customer: Users,
  milk: Milk,
  order: ClipboardList,
  shipment: Truck,
  subscription: Repeat2,
  invoice: Receipt,
  vendor: MapPin,
  analytics: Activity
}

function getValue(row: DirectoryRow, path: string): unknown {
  return path.split('.').reduce<unknown>((value, key) => {
    if (value && typeof value === 'object') return (value as Record<string, unknown>)[key]
    return undefined
  }, row)
}

function displayValue(value: unknown) {
  if (value === null || value === undefined || value === '') return '--'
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

export default function DirectoryView({
  title,
  eyebrow,
  description,
  resource,
  totalCount,
  columns,
  rows,
  error
}: {
  title: string
  eyebrow: string
  description: string
  resource: keyof typeof icons
  totalCount: number
  columns: DirectoryColumn[]
  rows: DirectoryRow[]
  error?: string
}) {
  const router = useRouter()
  const Icon = icons[resource]
  const [search, setSearch] = useState('')
  const visibleRows = useMemo(
    () =>
      rows.filter(row =>
        columns.some(column => displayValue(getValue(row, column.key)).toLowerCase().includes(search.toLowerCase()))
      ),
    [columns, rows, search]
  )

  return (
    <div className='mx-auto max-w-[1440px] px-5 py-8 md:px-8 md:py-10'>
      <div className='flex flex-col justify-between gap-5 sm:flex-row sm:items-end'>
        <div>
          <p className='text-xs font-semibold tracking-[0.14em] text-[#7d8b80] uppercase'>{eyebrow}</p>
          <h2 className='font-heading mt-2 text-3xl font-semibold tracking-tight text-[#20352a]'>{title}</h2>
          <p className='mt-2 max-w-2xl text-sm leading-6 text-[#7a887e]'>{description}</p>
        </div>
        <Button
          variant='outline'
          onClick={() => router.refresh()}
          className='h-9 gap-2 rounded-lg border-[#dfe7df] text-xs text-[#536b59]'>
          <Activity className='size-3.5' /> Refresh data
        </Button>
      </div>

      <div className='mt-7 flex flex-col gap-4 sm:flex-row'>
        <div className='flex min-h-[72px] flex-1 items-center gap-3 rounded-xl border border-[#e7ece6] bg-white px-4'>
          <span className='grid size-10 place-items-center rounded-lg bg-[#eaf2e8] text-[#3c7853]'>
            <Icon className='size-[18px]' />
          </span>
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
            placeholder={`Search ${resource}s`}
            aria-label={`Search ${resource}s`}
            className='h-11 rounded-xl border-[#e2e9e1] bg-white ps-10 text-sm'
          />
        </div>
      </div>

      <section className='mt-5 overflow-hidden rounded-xl border border-[#e7ece6] bg-white'>
        {error && (
          <p
            role='alert'
            className='border-b border-[#f1d7cd] bg-[#fff6f2] px-4 py-3 text-sm text-[#a34f39]'>
            {error}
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
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleRows.map((row, rowIndex) => (
              <TableRow
                key={String(row.id ?? rowIndex)}
                className='border-[#f0f2ef]'>
                {columns.map(column => {
                  const rawValue = getValue(row, column.key)
                  const value =
                    column.zeroValue && rawValue !== null && rawValue !== undefined && Number(rawValue) === 0
                      ? column.zeroValue
                      : displayValue(rawValue)
                  const isStatus = /status/i.test(column.key)
                  return (
                    <TableCell
                      key={column.key}
                      className='px-5 py-3.5 text-xs text-[#627168] capitalize'>
                      {isStatus ? (
                        <span
                          className={`inline-flex items-center gap-1.5 font-medium ${value === 'active' || value === 'delivered' || value === 'paid' ? 'text-[#4d855a]' : value === 'suspend' || value === 'pending' ? 'text-[#b27646]' : 'text-[#748178]'}`}>
                          <span
                            className={`size-1.5 rounded-full ${value === 'active' || value === 'delivered' || value === 'paid' ? 'bg-[#68a575]' : value === 'suspend' || value === 'pending' ? 'bg-[#d28b5e]' : 'bg-[#aab2ab]'}`}
                          />
                          {value}
                        </span>
                      ) : (
                        value
                      )}
                    </TableCell>
                  )
                })}
              </TableRow>
            ))}
            {!visibleRows.length && (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className='h-40 text-center text-sm text-[#869188]'>
                  {error ? 'Records could not be loaded.' : search ? 'No matching records.' : 'No records yet.'}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        <div className='border-t border-[#edf0ec] px-5 py-3 text-xs text-[#89958c]'>
          Showing {visibleRows.length} of {totalCount.toLocaleString()} records
        </div>
      </section>
    </div>
  )
}
