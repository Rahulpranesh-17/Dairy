'use client'

import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Activity, MapPin, Pencil, Plus, Search, Trash2, Users, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

export type StreetCustomer = {
  id: string
  username: string
  contactNumber: string
  streetId: string | null
}

export type StreetVendor = {
  id: string
  username: string
  contactNumber: string
  accountStatus: string
}

export type StreetRecord = {
  id: string
  streetName: string
  vendor: Pick<StreetVendor, 'id' | 'username'> | null
  customers: Pick<StreetCustomer, 'id' | 'username' | 'contactNumber'>[]
}

type StreetWorkspaceProps = {
  initialStreets: StreetRecord[]
  initialCustomers: StreetCustomer[]
  vendors: StreetVendor[]
  totalCount: number
  initialError: string
}

const streetSelection = 'id streetName vendor { id username } customers { id username contactNumber }'

export default function StreetWorkspace({
  initialStreets,
  initialCustomers,
  vendors,
  totalCount: initialCount,
  initialError
}: StreetWorkspaceProps) {
  const [streets, setStreets] = useState(initialStreets)
  const [customers, setCustomers] = useState(initialCustomers)
  const [totalCount, setTotalCount] = useState(initialCount)
  const [search, setSearch] = useState('')
  const [editorOpen, setEditorOpen] = useState(false)
  const [editingStreet, setEditingStreet] = useState<StreetRecord | null>(null)
  const [streetName, setStreetName] = useState('')
  const [vendorId, setVendorId] = useState('')
  const [selectedCustomerIds, setSelectedCustomerIds] = useState<string[]>([])
  const [deletingStreet, setDeletingStreet] = useState<StreetRecord | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(initialError)
  const [notice, setNotice] = useState('')

  const visibleStreets = useMemo(
    () =>
      streets.filter(street =>
        `${street.streetName} ${street.vendor?.username ?? ''} ${street.customers.map(customer => customer.username).join(' ')}`
          .toLowerCase()
          .includes(search.toLowerCase())
      ),
    [search, streets]
  )

  function openCreate() {
    setEditorOpen(true)
    setEditingStreet(null)
    setStreetName('')
    setVendorId('')
    setSelectedCustomerIds([])
    setError('')
    setNotice('')
  }

  function openEdit(street: StreetRecord) {
    setEditorOpen(true)
    setEditingStreet(street)
    setStreetName(street.streetName)
    setVendorId(street.vendor?.id ?? '')
    setSelectedCustomerIds(street.customers.map(customer => customer.id))
    setError('')
    setNotice('')
  }

  function closeEditor() {
    setEditorOpen(false)
    setEditingStreet(null)
    setStreetName('')
    setVendorId('')
    setSelectedCustomerIds([])
  }

  async function saveStreet(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!streetName.trim()) {
      setError('Enter a street name.')
      return
    }

    setPending(true)
    setError('')
    setNotice('')
    try {
      const response = await fetch('/api/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `mutation SaveStreetAssignments($id: ID, $streetName: String!, $vendorId: ID, $customerIds: [ID!]!) {
            saveStreetWithAssignments(id: $id, streetName: $streetName, vendorId: $vendorId, customerIds: $customerIds) {
              ${streetSelection}
            }
          }`,
          variables: {
            id: editingStreet?.id ?? null,
            streetName: streetName.trim(),
            vendorId: vendorId || null,
            customerIds: selectedCustomerIds
          }
        })
      })
      const result = await response.json()
      if (!response.ok || result.errors?.length)
        throw new Error(result.errors?.[0]?.message ?? 'Could not save this street.')

      const savedStreet = result.data.saveStreetWithAssignments as StreetRecord
      const selectedIds = new Set(selectedCustomerIds)
      setStreets(current => {
        const otherStreets = current.map(street =>
          street.id === savedStreet.id
            ? savedStreet
            : { ...street, customers: street.customers.filter(customer => !selectedIds.has(customer.id)) }
        )
        return editingStreet ? otherStreets : [savedStreet, ...otherStreets]
      })
      setCustomers(current =>
        current.map(customer => {
          if (selectedIds.has(customer.id)) return { ...customer, streetId: savedStreet.id }
          if (customer.streetId === savedStreet.id) return { ...customer, streetId: null }
          return customer
        })
      )
      if (!editingStreet) setTotalCount(count => count + 1)
      setNotice(editingStreet ? 'Street assignments updated.' : 'Street created.')
      closeEditor()
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not save this street.')
    } finally {
      setPending(false)
    }
  }

  async function deleteStreet() {
    if (!deletingStreet) return
    const target = deletingStreet
    setPending(true)
    setError('')
    setNotice('')
    try {
      const response = await fetch('/api/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: 'mutation DeleteStreet($id: ID!) { deleteStreet(id: $id) }',
          variables: { id: target.id }
        })
      })
      const result = await response.json()
      if (!response.ok || result.errors?.length)
        throw new Error(result.errors?.[0]?.message ?? 'Could not delete this street.')
      if (String(result.data?.deleteStreet) !== target.id)
        throw new Error('The street deletion could not be confirmed.')

      setStreets(current => current.filter(street => street.id !== target.id))
      setCustomers(current =>
        current.map(customer => (customer.streetId === target.id ? { ...customer, streetId: null } : customer))
      )
      setTotalCount(count => Math.max(0, count - 1))
      setDeletingStreet(null)
      setNotice('Street deleted. Customer assignments have been cleared.')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not delete this street.')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className='mx-auto max-w-[1440px] px-5 py-8 md:px-8 md:py-10'>
      <div className='flex flex-col justify-between gap-5 sm:flex-row sm:items-end'>
        <div>
          <p className='text-xs font-semibold tracking-[0.14em] text-[#7d8b80] uppercase'>DELIVERY ROUTES</p>
          <h2 className='font-heading mt-2 text-3xl font-semibold tracking-tight text-[#20352a]'>Street assignments</h2>
          <p className='mt-2 max-w-2xl text-sm leading-6 text-[#7a887e]'>
            Group customers by street and assign one vendor to each delivery route.
          </p>
        </div>
        <div className='flex gap-2'>
          <Button
            variant='outline'
            onClick={() => window.location.reload()}
            className='h-9 gap-2 rounded-lg border-[#dfe7df] text-xs text-[#536b59]'>
            <Activity className='size-3.5' /> Refresh
          </Button>
          <Button
            onClick={openCreate}
            disabled={pending || Boolean(initialError)}
            className='h-9 gap-2 rounded-lg bg-[#28664b] text-xs text-white hover:bg-[#1f553c]'>
            <Plus className='size-4' /> Add street
          </Button>
        </div>
      </div>

      <div className='mt-7 flex flex-col gap-4 sm:flex-row'>
        <div className='flex min-h-[72px] flex-1 items-center gap-3 rounded-xl border border-[#e7ece6] bg-white px-4'>
          <span className='grid size-10 place-items-center rounded-lg bg-[#eaf2e8] text-[#3c7853]'>
            <MapPin className='size-[18px]' />
          </span>
          <div>
            <p className='text-xs text-[#829087]'>Streets</p>
            <p className='mt-0.5 text-xl font-semibold text-[#263a2f] tabular-nums'>{totalCount.toLocaleString()}</p>
          </div>
        </div>
        <div className='relative flex flex-1 items-center sm:max-w-sm'>
          <Search className='pointer-events-none absolute start-3.5 size-4 text-[#94a097]' />
          <Input
            value={search}
            onChange={event => setSearch(event.target.value)}
            placeholder='Search streets, vendors, customers'
            aria-label='Search street assignments'
            className='h-11 rounded-xl border-[#e2e9e1] bg-white ps-10 text-sm'
          />
        </div>
      </div>

      {(error || notice) && (
        <p
          role={error ? 'alert' : 'status'}
          className={`mt-4 rounded-lg border px-4 py-3 text-sm ${error ? 'border-[#f1d7cd] bg-[#fff6f2] text-[#a34f39]' : 'border-[#d8e9d9] bg-[#f4faf2] text-[#3e7650]'}`}>
          {error || notice}
        </p>
      )}

      <section className='mt-5 overflow-hidden rounded-xl border border-[#e7ece6] bg-white'>
        <Table>
          <TableHeader className='bg-[#fafbf9]'>
            <TableRow className='border-[#edf0ec] hover:bg-transparent'>
              <TableHead className='h-11 px-5 text-[11px] font-semibold tracking-wide text-[#88958b] uppercase'>
                Street
              </TableHead>
              <TableHead className='h-11 text-[11px] font-semibold tracking-wide text-[#88958b] uppercase'>
                Vendor
              </TableHead>
              <TableHead className='h-11 text-[11px] font-semibold tracking-wide text-[#88958b] uppercase'>
                Customers
              </TableHead>
              <TableHead className='h-11 px-5 text-end text-[11px] font-semibold tracking-wide text-[#88958b] uppercase'>
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibleStreets.map(street => (
              <TableRow
                key={street.id}
                className='border-[#f0f2ef]'>
                <TableCell className='px-5 py-3.5 text-sm font-medium text-[#33473a]'>{street.streetName}</TableCell>
                <TableCell className='text-xs text-[#627168]'>
                  {street.vendor?.username ?? <span className='text-[#9aa39b]'>Unassigned</span>}
                </TableCell>
                <TableCell className='max-w-[420px]'>
                  <div className='flex items-start gap-2 text-xs text-[#627168]'>
                    <Users className='mt-0.5 size-3.5 shrink-0 text-[#829087]' />
                    <span>
                      {street.customers.length
                        ? `${street.customers.length}: ${street.customers.map(customer => customer.username).join(', ')}`
                        : 'No customers assigned'}
                    </span>
                  </div>
                </TableCell>
                <TableCell className='px-5 text-end'>
                  <div className='inline-flex items-center gap-1'>
                    <Button
                      variant='ghost'
                      size='icon-sm'
                      disabled={pending || Boolean(initialError)}
                      title='Edit street and assignments'
                      aria-label={`Edit ${street.streetName}`}
                      onClick={() => openEdit(street)}>
                      <Pencil className='size-3.5' />
                    </Button>
                    <Button
                      variant='ghost'
                      size='icon-sm'
                      disabled={pending || Boolean(initialError)}
                      title='Delete street'
                      aria-label={`Delete ${street.streetName}`}
                      onClick={() => {
                        setError('')
                        setDeletingStreet(street)
                      }}
                      className='text-[#a86250] hover:text-[#964d3b]'>
                      <Trash2 className='size-3.5' />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {!visibleStreets.length && (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className='h-40 text-center text-sm text-[#869188]'>
                  {initialError
                    ? 'Street data could not be loaded.'
                    : search
                      ? 'No matching streets.'
                      : 'No streets yet.'}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        <div className='border-t border-[#edf0ec] px-5 py-3 text-xs text-[#89958c]'>
          Showing {visibleStreets.length} of {totalCount.toLocaleString()} streets
        </div>
      </section>

      {editorOpen && (
        <div className='fixed inset-0 z-50 grid place-items-center bg-[#14251d]/35 p-4'>
          <section
            role='dialog'
            aria-modal='true'
            aria-labelledby='street-dialog-title'
            className='max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-xl'>
            <div className='flex items-start justify-between border-b border-[#edf0ec] px-6 py-5'>
              <div>
                <h3
                  id='street-dialog-title'
                  className='font-heading text-lg font-semibold text-[#263b2f]'>
                  {editingStreet ? 'Edit street assignments' : 'Add a street'}
                </h3>
                <p className='mt-1 text-xs text-[#849188]'>
                  Each street can have one vendor and multiple customers. A customer selected here will move from their
                  current street, if assigned.
                </p>
              </div>
              <Button
                variant='ghost'
                size='icon-sm'
                disabled={pending}
                onClick={closeEditor}
                aria-label='Close street form'>
                <X className='size-4' />
              </Button>
            </div>
            <form
              onSubmit={saveStreet}
              className='space-y-5 px-6 py-5'>
              <label className='block space-y-1.5 text-xs font-medium text-[#46594b]'>
                Street name
                <Input
                  value={streetName}
                  onChange={event => setStreetName(event.target.value)}
                  required
                  maxLength={100}
                  className='h-10 rounded-lg text-sm'
                  placeholder='Enter a street name'
                />
              </label>
              <label className='block space-y-1.5 text-xs font-medium text-[#46594b]'>
                Assigned vendor
                <select
                  value={vendorId}
                  onChange={event => setVendorId(event.target.value)}
                  className='h-10 w-full rounded-lg border border-[#dce5da] bg-white px-3 text-sm text-[#34473b] outline-none focus-visible:ring-2 focus-visible:ring-[#75a184]'>
                  <option value=''>No vendor assigned</option>
                  {vendors.map(vendor => (
                    <option
                      key={vendor.id}
                      value={vendor.id}>
                      {vendor.username} ({vendor.contactNumber})
                    </option>
                  ))}
                </select>
              </label>
              <fieldset className='space-y-2'>
                <legend className='text-xs font-medium text-[#46594b]'>
                  Customers ({selectedCustomerIds.length} selected)
                </legend>
                <div className='max-h-64 overflow-y-auto rounded-lg border border-[#e7ece6]'>
                  {customers.map(customer => {
                    const checked = selectedCustomerIds.includes(customer.id)
                    const currentStreet = streets.find(street => street.id === customer.streetId)
                    return (
                      <label
                        key={customer.id}
                        className='flex cursor-pointer items-center gap-3 border-b border-[#f0f2ef] px-3 py-2.5 last:border-b-0 hover:bg-[#fafbf9]'>
                        <input
                          type='checkbox'
                          checked={checked}
                          onChange={event =>
                            setSelectedCustomerIds(current =>
                              event.target.checked
                                ? [...current, customer.id]
                                : current.filter(id => id !== customer.id)
                            )
                          }
                          className='size-4 accent-[#28664b]'
                        />
                        <span className='min-w-0 flex-1'>
                          <span className='block truncate text-xs font-medium text-[#33473a]'>{customer.username}</span>
                          <span className='mt-0.5 block text-[11px] text-[#829087]'>
                            {customer.contactNumber}
                            {currentStreet && currentStreet.id !== editingStreet?.id
                              ? ` · Currently on ${currentStreet.streetName}`
                              : ''}
                          </span>
                        </span>
                      </label>
                    )
                  })}
                  {!customers.length && (
                    <p className='px-3 py-5 text-center text-xs text-[#869188]'>No customers are available.</p>
                  )}
                </div>
              </fieldset>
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
                  disabled={pending}
                  onClick={closeEditor}
                  className='rounded-lg'>
                  Cancel
                </Button>
                <Button
                  type='submit'
                  disabled={pending}
                  className='rounded-lg bg-[#28664b] text-white hover:bg-[#1f553c]'>
                  {pending ? 'Saving...' : editingStreet ? 'Save assignments' : 'Create street'}
                </Button>
              </div>
            </form>
          </section>
        </div>
      )}

      {deletingStreet && (
        <div className='fixed inset-0 z-50 grid place-items-center bg-[#14251d]/35 p-4'>
          <section
            role='alertdialog'
            aria-modal='true'
            aria-labelledby='delete-street-title'
            className='w-full max-w-md rounded-xl bg-white p-6 shadow-xl'>
            <h3
              id='delete-street-title'
              className='font-heading text-lg font-semibold text-[#263b2f]'>
              Delete {deletingStreet.streetName}?
            </h3>
            <p className='mt-2 text-sm leading-6 text-[#78877c]'>
              This removes the street and clears its vendor and customer assignments. Existing orders are kept but
              detached from the street.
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
                onClick={() => setDeletingStreet(null)}
                className='rounded-lg'>
                Cancel
              </Button>
              <Button
                variant='destructive'
                disabled={pending}
                onClick={deleteStreet}
                className='rounded-lg'>
                {pending ? 'Deleting...' : 'Delete street'}
              </Button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
