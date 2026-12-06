'use client'

import { useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import {
  ArrowDownToLine,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  X
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { milkTypeOptions } from '../../crud-definitions'

export type CustomerSubscription = {
  id: string
  milkType: string
  deliverySession: string
  quantity: number | string
  status: string
}

export type CustomerRecord = {
  id: string
  username: string
  contactNumber: string
  userRole: string
  accountStatus: string
  billingCycle: string
  subscriptions: CustomerSubscription[]
}

type CustomerWorkspaceProps = {
  initialCustomers: CustomerRecord[]
  pageInfo: { hasNextPage: boolean; endCursor: string | null }
  totalCount: number
  initialError?: string
}

const customerQuery = `query CustomersPage($first: Int, $after: String) {
  customers(first: $first, after: $after) {
    edges { node { id username contactNumber userRole accountStatus billingCycle subscriptions { id milkType deliverySession quantity status } } }
    pageInfo { hasNextPage endCursor }
    totalCount
  }
}`

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part[0]?.toUpperCase())
    .join('')
}

export default function CustomerWorkspace({
  initialCustomers,
  pageInfo: initialPageInfo,
  totalCount: initialCount,
  initialError
}: CustomerWorkspaceProps) {
  const [customers, setCustomers] = useState(initialCustomers)
  const [pageInfo, setPageInfo] = useState(initialPageInfo)
  const [totalCount, setTotalCount] = useState(initialCount)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('ALL')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState<CustomerRecord | null>(null)
  const [deletingCustomer, setDeletingCustomer] = useState<CustomerRecord | null>(null)
  const [confirmingSubscriptionCustomer, setConfirmingSubscriptionCustomer] = useState<CustomerRecord | null>(null)
  const [subscriptionCustomer, setSubscriptionCustomer] = useState<CustomerRecord | null>(null)
  const [editingSubscription, setEditingSubscription] = useState<CustomerSubscription | null>(null)
  const [subscriptionMode, setSubscriptionMode] = useState<'list' | 'form'>('list')
  const [subscriptionPending, setSubscriptionPending] = useState(false)
  const [subscriptionError, setSubscriptionError] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(initialError ?? '')
  const [notice, setNotice] = useState('')

  const filteredCustomers = useMemo(
    () =>
      customers.filter(customer => {
        const matchesSearch = `${customer.username} ${customer.contactNumber}`
          .toLowerCase()
          .includes(search.toLowerCase())
        return matchesSearch && (status === 'ALL' || customer.accountStatus === status)
      }),
    [customers, search, status]
  )

  async function loadMore() {
    if (!pageInfo.endCursor) return
    setPending(true)
    setError('')
    try {
      const response = await fetch('/api/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: customerQuery, variables: { first: 25, after: pageInfo.endCursor } })
      })
      const result = await response.json()
      if (!response.ok || result.errors?.length)
        throw new Error(result.errors?.[0]?.message ?? 'Could not load more customers.')
      const connection = result.data.customers
      setCustomers(current => [...current, ...connection.edges.map((edge: { node: CustomerRecord }) => edge.node)])
      setPageInfo(connection.pageInfo)
      setTotalCount(Number(connection.totalCount))
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not load more customers.')
    } finally {
      setPending(false)
    }
  }

  function exportCustomers() {
    const headers = ['Name', 'Contact number', 'Billing cycle', 'Account status']
    const lines = filteredCustomers.map(customer => [
      customer.username,
      customer.contactNumber,
      customer.billingCycle,
      customer.accountStatus
    ])
    const csv = [headers, ...lines]
      .map(row => row.map(value => `"${value.replaceAll('"', '""')}"`).join(','))
      .join('\r\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'dairyland-customers.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  async function saveCustomer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formElement = event.currentTarget
    setPending(true)
    setError('')
    setNotice('')
    const formData = new FormData(formElement)
    const customer = {
      username: String(formData.get('username')).trim(),
      contactNumber: String(formData.get('contactNumber')).trim(),
      password: String(formData.get('password')),
      userRole: 'CUSTOMER',
      accountStatus: editingCustomer?.accountStatus ?? 'ACTIVE',
      billingCycle: String(formData.get('billingCycle'))
    }

    try {
      const editing = editingCustomer
      const response = await fetch('/api/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: `${editing ? 'mutation UpdateCustomer($id: ID!, $customer: CustomerRequest!) {' : 'mutation CreateCustomer($customer: CustomerRequest!) {'}
            ${editing ? 'updateCustomer(id: $id, customer: $customer)' : 'saveCustomer(customer: $customer)'} { id username contactNumber userRole accountStatus billingCycle subscriptions { id milkType deliverySession quantity status } }
          }`,
          variables: editing ? { id: editing.id, customer } : { customer }
        })
      })
      const result = await response.json()
      if (!response.ok || result.errors?.length)
        throw new Error(result.errors?.[0]?.message ?? `Could not ${editing ? 'update' : 'create'} customer.`)
      const savedCustomer = result.data[editing ? 'updateCustomer' : 'saveCustomer'] as CustomerRecord
      setCustomers(current =>
        editing ? current.map(item => (item.id === editing.id ? savedCustomer : item)) : [savedCustomer, ...current]
      )
      if (!editing) setTotalCount(count => count + 1)
      setNotice(editing ? 'Customer updated successfully.' : 'Customer added successfully.')
      setDialogOpen(false)
      setEditingCustomer(null)
      formElement.reset()
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not save customer.')
    } finally {
      setPending(false)
    }
  }

  async function updateCustomerStatus(customer: CustomerRecord, accountStatus: string) {
    setPending(true)
    setError('')
    setNotice('')
    try {
      const response = await fetch('/api/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query:
            'mutation UpdateCustomerStatus($id: ID!, $status: AccountStatus!) { updateCustomerAccountStatus(id: $id, status: $status) { id accountStatus } }',
          variables: { id: customer.id, status: accountStatus }
        })
      })
      const result = await response.json()
      if (!response.ok || result.errors?.length)
        throw new Error(result.errors?.[0]?.message ?? 'Could not update customer status.')
      const savedStatus = result.data.updateCustomerAccountStatus.accountStatus as string
      setCustomers(current =>
        current.map(item => (item.id === customer.id ? { ...item, accountStatus: savedStatus } : item))
      )
      setNotice('Customer status updated.')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not update customer status.')
    } finally {
      setPending(false)
    }
  }

  async function deleteCustomer() {
    if (!deletingCustomer) return
    const target = deletingCustomer
    setPending(true)
    setError('')
    setNotice('')

    try {
      const response = await fetch('/api/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: 'mutation DeleteCustomer($id: ID!) { deleteCustomer(id: $id) }',
          variables: { id: target.id }
        })
      })
      const deleteResult = await response.json()

      const refreshedResponse = await fetch('/api/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: customerQuery, variables: { first: 1000, after: null } })
      })
      const refreshedResult = await refreshedResponse.json()
      if (!refreshedResponse.ok || refreshedResult.errors?.length)
        throw new Error(refreshedResult.errors?.[0]?.message ?? 'Could not verify whether the customer was deleted.')

      const connection = refreshedResult.data.customers
      const refreshedCustomers = connection.edges.map((edge: { node: CustomerRecord }) => edge.node)
      setCustomers(refreshedCustomers)
      setPageInfo(connection.pageInfo)
      setTotalCount(Number(connection.totalCount))
      setDeletingCustomer(null)

      if (refreshedCustomers.some((customer: CustomerRecord) => customer.id === target.id)) {
        throw new Error(
          deleteResult.errors?.[0]?.message ?? 'The customer is still present; no deletion was confirmed.'
        )
      }

      setNotice('Customer deleted.')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not delete customer.')
    } finally {
      setPending(false)
    }
  }

  function openCreateDialog() {
    setEditingCustomer(null)
    setError('')
    setDialogOpen(true)
  }

  function addSubscription(customer: CustomerRecord) {
    if (customer.subscriptions.length > 0) {
      setConfirmingSubscriptionCustomer(customer)
      return
    }

    setSubscriptionCustomer(customer)
    setSubscriptionMode('form')
    setEditingSubscription(null)
    setSubscriptionError('')
  }

  function confirmAddSubscription() {
    if (!confirmingSubscriptionCustomer) return
    setSubscriptionCustomer(confirmingSubscriptionCustomer)
    setSubscriptionMode('form')
    setEditingSubscription(null)
    setSubscriptionError('')
    setConfirmingSubscriptionCustomer(null)
  }

  function openSubscriptions(customer: CustomerRecord) {
    setSubscriptionCustomer(customer)
    setSubscriptionError('')
    const existingSubscription = customer.subscriptions[0]
    setEditingSubscription(customer.subscriptions.length === 1 ? existingSubscription : null)
    setSubscriptionMode(customer.subscriptions.length > 1 ? 'list' : 'form')
  }

  function closeSubscriptionDialog() {
    if (subscriptionPending) return
    setSubscriptionCustomer(null)
    setEditingSubscription(null)
    setSubscriptionError('')
  }

  async function saveSubscription(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!subscriptionCustomer) return

    const formData = new FormData(event.currentTarget)
    const subscription = {
      customerId: subscriptionCustomer.id,
      milkType: String(formData.get('milkType')),
      deliverySession: String(formData.get('deliverySession')),
      quantity: Number(formData.get('quantity'))
    }
    const editing = editingSubscription
    setSubscriptionPending(true)
    setSubscriptionError('')

    try {
      const response = await fetch('/api/graphql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: editing
            ? 'mutation UpdateSubscription($id: ID!, $subscription: SubscriptionRequest!) { updateSubscription(id: $id, subscription: $subscription) { id milkType deliverySession quantity status } }'
            : 'mutation SaveSubscription($subscription: SubscriptionRequest!) { saveSubscription(subscription: $subscription) { id milkType deliverySession quantity status } }',
          variables: editing ? { id: editing.id, subscription } : { subscription }
        })
      })
      const result = await response.json()
      const resultKey = editing ? 'updateSubscription' : 'saveSubscription'
      if (!response.ok || result.errors?.length)
        throw new Error(result.errors?.[0]?.message ?? `Could not ${editing ? 'update' : 'create'} subscription.`)

      const savedSubscription = result.data[resultKey] as CustomerSubscription
      const updateSubscriptions = (customer: CustomerRecord) => ({
        ...customer,
        subscriptions: editing
          ? customer.subscriptions.map(item => (item.id === editing.id ? savedSubscription : item))
          : [savedSubscription, ...customer.subscriptions]
      })
      setCustomers(current =>
        current.map(customer => (customer.id === subscriptionCustomer.id ? updateSubscriptions(customer) : customer))
      )
      setSubscriptionCustomer(current => (current ? updateSubscriptions(current) : current))

      if (!editing) {
        setNotice('Subscription added.')
        setSubscriptionCustomer(null)
        setEditingSubscription(null)
        setSubscriptionError('')
      } else {
        setSubscriptionMode('list')
        setEditingSubscription(null)
        setNotice('Subscription updated.')
      }
    } catch (requestError) {
      setSubscriptionError(requestError instanceof Error ? requestError.message : 'Could not save the subscription.')
    } finally {
      setSubscriptionPending(false)
    }
  }

  return (
    <div className='mx-auto max-w-[1440px] px-5 py-8 md:px-8 md:py-10'>
      <div className='flex flex-col justify-between gap-5 sm:flex-row sm:items-end'>
        <div>
          <p className='text-xs font-semibold tracking-[0.14em] text-[#7d8b80] uppercase'>CUSTOMER DIRECTORY</p>
          <h2 className='font-heading mt-2 text-3xl font-semibold tracking-tight text-[#20352a]'>
            Know every doorstep.
          </h2>
          <p className='mt-2 max-w-xl text-sm leading-6 text-[#7a887e]'>
            Keep customer details and billing cycles tidy, so each morning starts on the right foot.
          </p>
        </div>
        <Button
          onClick={openCreateDialog}
          className='h-10 gap-2 rounded-lg bg-[#28664b] px-4 text-sm text-white hover:bg-[#1f553c]'>
          <Plus className='size-4' /> Add customer
        </Button>
      </div>

      <div className='mt-7 grid gap-3 sm:grid-cols-[1fr_auto]'>
        <div className='flex min-h-16 items-center gap-3 rounded-xl border border-[#e7ece6] bg-white px-4'>
          <span className='grid size-9 place-items-center rounded-lg bg-[#eaf2e8] text-[#3c7853]'>
            <Users className='size-[18px]' />
          </span>
          <div>
            <p className='text-xs text-[#829087]'>Customers in directory</p>
            <p className='mt-0.5 text-lg font-semibold text-[#263a2f] tabular-nums'>{totalCount.toLocaleString()}</p>
          </div>
        </div>
        <div className='flex items-center gap-2 rounded-xl border border-[#e7ece6] bg-white px-4 py-3 text-xs text-[#718076]'>
          <span className='size-2 rounded-full bg-[#66a274]' /> Customer accounts
          <ArrowUpRight className='ms-2 size-3.5 text-[#99a39a]' />
        </div>
      </div>

      <section className='mt-5 overflow-hidden rounded-xl border border-[#e7ece6] bg-white'>
        <div className='flex flex-col gap-3 border-b border-[#edf0ec] p-4 sm:flex-row sm:items-center sm:justify-between'>
          <div>
            <h3 className='text-sm font-semibold text-[#31483a]'>All customers</h3>
            <p className='mt-1 text-xs text-[#87938a]'>Search by name or contact number</p>
          </div>
          <div className='flex flex-col gap-2 sm:flex-row'>
            <div className='relative'>
              <Search className='pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-[#94a097]' />
              <Input
                value={search}
                onChange={event => setSearch(event.target.value)}
                placeholder='Search customers'
                aria-label='Search customers'
                className='h-9 w-full rounded-lg border-[#e5eae4] ps-9 text-sm sm:w-56'
              />
            </div>
            <label className='relative'>
              <span className='sr-only'>Filter by account status</span>
              <select
                value={status}
                onChange={event => setStatus(event.target.value)}
                className='h-9 w-full appearance-none rounded-lg border border-[#e5eae4] bg-white py-0 ps-3 pe-9 text-xs text-[#526257] outline-none focus-visible:ring-2 focus-visible:ring-[#75a184] sm:w-40'>
                <option value='ALL'>All statuses</option>
                <option value='ACTIVE'>Active</option>
                <option value='INACTIVE'>Inactive</option>
                <option value='SUSPEND'>Suspended</option>
              </select>
              <ChevronDown className='pointer-events-none absolute end-3 top-1/2 size-3.5 -translate-y-1/2 text-[#8b978e]' />
            </label>
            <Button
              variant='outline'
              size='icon'
              title='Export filtered customers'
              aria-label='Export filtered customers'
              onClick={exportCustomers}
              className='hidden size-9 rounded-lg border-[#e5eae4] text-[#64746a] sm:inline-flex'>
              <ArrowDownToLine className='size-4' />
            </Button>
          </div>
        </div>

        {(error || notice) && (
          <p
            role={error ? 'alert' : 'status'}
            className={`border-b px-4 py-3 text-sm ${error ? 'border-[#f1d7cd] bg-[#fff6f2] text-[#a34f39]' : 'border-[#d8e9d9] bg-[#f4faf2] text-[#3e7650]'}`}>
            {error || notice}
          </p>
        )}

        <Table className='min-w-[760px]'>
          <TableHeader className='bg-[#fafbf9]'>
            <TableRow className='border-[#edf0ec] hover:bg-transparent'>
              <TableHead className='h-11 px-5 text-[11px] font-semibold tracking-wide text-[#88958b] uppercase'>
                Customer
              </TableHead>
              <TableHead className='h-11 text-[11px] font-semibold tracking-wide text-[#88958b] uppercase'>
                Contact
              </TableHead>
              <TableHead className='h-11 text-[11px] font-semibold tracking-wide text-[#88958b] uppercase'>
                Billing cycle
              </TableHead>
              <TableHead className='h-11 text-[11px] font-semibold tracking-wide text-[#88958b] uppercase'>
                Account status
              </TableHead>
              <TableHead className='h-11 px-5 text-end text-[11px] font-semibold tracking-wide text-[#88958b] uppercase'>
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredCustomers.map(customer => (
              <TableRow
                key={customer.id}
                className='border-[#f0f2ef]'>
                <TableCell className='px-5 py-3.5'>
                  <div className='flex items-center gap-3'>
                    <span className='grid size-9 shrink-0 place-items-center rounded-full bg-[#edf3ea] text-xs font-semibold text-[#487253]'>
                      {initials(customer.username)}
                    </span>
                    <span className='font-medium text-[#33473a]'>{customer.username}</span>
                  </div>
                </TableCell>
                <TableCell className='text-xs text-[#6f7d73] tabular-nums'>{customer.contactNumber}</TableCell>
                <TableCell>
                  <span className='rounded-md bg-[#f4f6f2] px-2 py-1 text-xs text-[#68766d] capitalize'>
                    {customer.billingCycle.toLowerCase()}
                  </span>
                </TableCell>
                <TableCell>
                  <select
                    aria-label={`Change status for ${customer.username}`}
                    value={customer.accountStatus}
                    disabled={pending}
                    onChange={event => updateCustomerStatus(customer, event.target.value)}
                    className='h-8 min-w-28 rounded-md border border-[#e2e9e1] bg-white px-2 text-xs text-[#526257] capitalize outline-none focus-visible:ring-2 focus-visible:ring-[#75a184]'>
                    <option value='ACTIVE'>Active</option>
                    <option value='INACTIVE'>Inactive</option>
                    <option value='SUSPEND'>Suspended</option>
                  </select>
                </TableCell>
                <TableCell className='px-5 text-end'>
                  <div className='inline-flex items-center gap-1'>
                    <Button
                      variant='outline'
                      size='sm'
                      disabled={subscriptionPending}
                      onClick={() => addSubscription(customer)}
                      className='h-8 rounded-lg border-[#dce7dc] px-2.5 text-xs text-[#3b7050]'>
                      <Plus className='size-3.5' />
                      Add subscription
                    </Button>
                    {customer.subscriptions.length > 0 && (
                      <Button
                        variant='outline'
                        size='sm'
                        disabled={subscriptionPending}
                        onClick={() => openSubscriptions(customer)}
                        className='h-8 rounded-lg border-[#dce7dc] px-2.5 text-xs text-[#3b7050]'>
                        <Pencil className='size-3.5' />
                        Update subscription
                      </Button>
                    )}
                    <Button
                      variant='ghost'
                      size='icon-sm'
                      title='Edit customer'
                      aria-label={`Edit ${customer.username}`}
                      onClick={() => {
                        setEditingCustomer(customer)
                        setError('')
                        setDialogOpen(true)
                      }}>
                      <Pencil className='size-3.5' />
                    </Button>
                    <Button
                      variant='ghost'
                      size='icon-sm'
                      title='Delete customer'
                      aria-label={`Delete ${customer.username}`}
                      onClick={() => {
                        setDeletingCustomer(customer)
                        setError('')
                      }}
                      className='text-[#a86250] hover:text-[#964d3b]'>
                      <Trash2 className='size-3.5' />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {!filteredCustomers.length && (
              <TableRow>
                <TableCell
                  colSpan={5}
                  className='h-44 text-center'>
                  <div className='mx-auto flex max-w-sm flex-col items-center'>
                    <span className='grid size-10 place-items-center rounded-full bg-[#f1f5ef] text-[#73917a]'>
                      <Users className='size-5' />
                    </span>
                    <p className='mt-3 text-sm font-medium text-[#47594d]'>
                      {initialError
                        ? 'Customer list unavailable'
                        : search || status !== 'ALL'
                          ? 'No matching customers'
                          : 'Your directory is ready'}
                    </p>
                    <p className='mt-1 text-xs leading-5 text-[#8a968d]'>
                      {initialError ||
                        (search || status !== 'ALL'
                          ? 'Try changing your search or status filter.'
                          : 'Add your first customer to get started.')}
                    </p>
                    {!initialError && !search && status === 'ALL' && (
                      <Button
                        variant='outline'
                        size='sm'
                        onClick={openCreateDialog}
                        className='mt-4 rounded-lg border-[#dce7dc] text-[#3b7050]'>
                        <Plus className='size-3.5' /> Add customer
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        <div className='flex flex-col items-center justify-between gap-3 border-t border-[#edf0ec] px-4 py-3 sm:flex-row'>
          <p className='text-xs text-[#89958c]'>
            Showing {filteredCustomers.length} of {totalCount.toLocaleString()} customers
          </p>
          {pageInfo.hasNextPage && (
            <Button
              variant='outline'
              size='sm'
              disabled={pending}
              onClick={loadMore}
              className='rounded-lg border-[#e2e9e1] text-xs text-[#536b59]'>
              <ChevronLeft className='size-3.5' /> {pending ? 'Loading...' : 'Load more'}{' '}
              <ChevronRight className='size-3.5' />
            </Button>
          )}
        </div>
      </section>

      {confirmingSubscriptionCustomer && (
        <div className='fixed inset-0 z-[60] grid place-items-center bg-[#14251d]/35 p-4'>
          <section
            role='alertdialog'
            aria-modal='true'
            aria-labelledby='add-another-subscription-title'
            aria-describedby='add-another-subscription-description'
            className='w-full max-w-md rounded-xl bg-white p-6 shadow-xl'>
            <h3
              id='add-another-subscription-title'
              className='font-heading text-lg font-semibold text-[#263b2f]'>
              Add another subscription?
            </h3>
            <p
              id='add-another-subscription-description'
              className='mt-2 text-sm leading-6 text-[#78877c]'>
              {confirmingSubscriptionCustomer.username} already has{' '}
              {confirmingSubscriptionCustomer.subscriptions.length}{' '}
              {confirmingSubscriptionCustomer.subscriptions.length === 1 ? 'subscription' : 'subscriptions'}. Adding
              this will create an additional subscription for this customer.
            </p>
            <div className='mt-6 flex justify-end gap-2'>
              <Button
                variant='outline'
                onClick={() => setConfirmingSubscriptionCustomer(null)}
                className='rounded-lg'>
                Cancel
              </Button>
              <Button
                onClick={confirmAddSubscription}
                className='rounded-lg bg-[#28664b] text-white hover:bg-[#1f553c]'>
                Add another
              </Button>
            </div>
          </section>
        </div>
      )}

      {subscriptionCustomer && (
        <div
          className='fixed inset-0 z-50 grid place-items-center bg-[#14251d]/35 p-4'
          onMouseDown={event => {
            if (event.target === event.currentTarget) closeSubscriptionDialog()
          }}>
          <section
            role='dialog'
            aria-modal='true'
            aria-labelledby='subscription-dialog-title'
            className='max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl bg-white shadow-xl'>
            <div className='flex items-start justify-between border-b border-[#edf0ec] px-6 py-5'>
              <div>
                <h3
                  id='subscription-dialog-title'
                  className='font-heading text-lg font-semibold text-[#263b2f]'>
                  {subscriptionMode === 'list'
                    ? `${subscriptionCustomer.username}’s subscriptions`
                    : editingSubscription
                      ? 'Update subscription'
                      : 'Add subscription'}
                </h3>
                <p className='mt-1 text-xs text-[#849188]'>
                  {subscriptionMode === 'list'
                    ? 'Choose a subscription to update. Full subscription details remain in the Subscriptions directory.'
                    : `Subscription for ${subscriptionCustomer.username}`}
                </p>
              </div>
              <Button
                variant='ghost'
                size='icon-sm'
                disabled={subscriptionPending}
                onClick={closeSubscriptionDialog}
                aria-label='Close subscriptions'
                className='rounded-md text-[#78867c]'>
                <X className='size-4' />
              </Button>
            </div>

            {subscriptionMode === 'list' ? (
              <div className='space-y-3 px-6 py-5'>
                {subscriptionCustomer.subscriptions.map(subscription => (
                  <div
                    key={subscription.id}
                    className='flex flex-col justify-between gap-3 rounded-lg border border-[#e7ece6] p-4 sm:flex-row sm:items-center'>
                    <div>
                      <p className='text-sm font-medium text-[#33473a]'>
                        {milkTypeOptions.find(option => option.value === subscription.milkType)?.label ??
                          subscription.milkType}
                      </p>
                      <p className='mt-1 text-xs text-[#7a887e]'>
                        {subscription.deliverySession.toLowerCase().replaceAll('_', ' ')} · {subscription.quantity} ·{' '}
                        {subscription.status.toLowerCase()}
                      </p>
                    </div>
                    <Button
                      variant='outline'
                      size='sm'
                      onClick={() => {
                        setEditingSubscription(subscription)
                        setSubscriptionError('')
                        setSubscriptionMode('form')
                      }}
                      className='rounded-lg border-[#dce7dc] text-xs text-[#3b7050]'>
                      <Pencil className='size-3.5' /> Update
                    </Button>
                  </div>
                ))}
                <div className='flex justify-end border-t border-[#edf0ec] pt-4'>
                  <Button
                    variant='outline'
                    onClick={closeSubscriptionDialog}
                    className='rounded-lg'>
                    Close
                  </Button>
                </div>
              </div>
            ) : (
              <form
                key={editingSubscription?.id ?? 'new-subscription'}
                onSubmit={saveSubscription}
                className='space-y-4 px-6 py-5'>
                <label className='block space-y-1.5 text-xs font-medium text-[#46594b]'>
                  Milk type
                  <select
                    name='milkType'
                    required
                    defaultValue={editingSubscription?.milkType ?? milkTypeOptions[0].value}
                    className='h-10 w-full rounded-lg border border-[#dce5da] bg-white px-3 text-sm text-[#34473b] outline-none focus-visible:ring-2 focus-visible:ring-[#75a184]'>
                    {milkTypeOptions.map(option => (
                      <option
                        key={option.value}
                        value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className='block space-y-1.5 text-xs font-medium text-[#46594b]'>
                  Delivery session
                  <select
                    name='deliverySession'
                    required
                    defaultValue={editingSubscription?.deliverySession ?? 'MORNING'}
                    className='h-10 w-full rounded-lg border border-[#dce5da] bg-white px-3 text-sm text-[#34473b] outline-none focus-visible:ring-2 focus-visible:ring-[#75a184]'>
                    <option value='MORNING'>Morning</option>
                    <option value='EVENING'>Evening</option>
                    <option value='BOTH'>Morning and evening</option>
                  </select>
                </label>
                <label className='block space-y-1.5 text-xs font-medium text-[#46594b]'>
                  Quantity
                  <Input
                    name='quantity'
                    type='number'
                    required
                    min='0.01'
                    step='0.01'
                    defaultValue={editingSubscription?.quantity ?? ''}
                    className='h-10 rounded-lg text-sm'
                    placeholder='e.g. 1.00'
                  />
                </label>
                {subscriptionError && (
                  <p
                    role='alert'
                    className='rounded-lg border border-[#f1d7cd] bg-[#fff6f2] px-3 py-2 text-xs text-[#a34f39]'>
                    {subscriptionError}
                  </p>
                )}
                <div className='flex justify-end gap-2 border-t border-[#edf0ec] pt-4'>
                  <Button
                    type='button'
                    variant='outline'
                    disabled={subscriptionPending}
                    onClick={() => {
                      if (editingSubscription) {
                        setSubscriptionMode('list')
                        setEditingSubscription(null)
                        setSubscriptionError('')
                      } else {
                        closeSubscriptionDialog()
                      }
                    }}
                    className='rounded-lg'>
                    {editingSubscription ? 'Back' : 'Cancel'}
                  </Button>
                  <Button
                    type='submit'
                    disabled={subscriptionPending}
                    className='rounded-lg bg-[#28664b] text-white hover:bg-[#1f553c]'>
                    {subscriptionPending ? 'Saving...' : editingSubscription ? 'Save changes' : 'Create subscription'}
                  </Button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}

      {(dialogOpen || editingCustomer) && (
        <div
          className='fixed inset-0 z-50 grid place-items-center bg-[#14251d]/35 p-4'
          onMouseDown={event => {
            if (event.target === event.currentTarget) setDialogOpen(false)
          }}>
          <section
            role='dialog'
            aria-modal='true'
            aria-labelledby='customer-dialog-title'
            className='max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white shadow-xl'>
            <div className='flex items-start justify-between border-b border-[#edf0ec] px-6 py-5'>
              <div>
                <h3
                  id='customer-dialog-title'
                  className='font-heading text-lg font-semibold text-[#263b2f]'>
                  {editingCustomer ? 'Edit customer' : 'Add a customer'}
                </h3>
                <p className='mt-1 text-xs text-[#849188]'>
                  {editingCustomer
                    ? 'Update account details and billing preferences.'
                    : 'Create an account for a new doorstep.'}
                </p>
              </div>
              <Button
                variant='ghost'
                size='icon-sm'
                onClick={() => {
                  setDialogOpen(false)
                  setEditingCustomer(null)
                }}
                aria-label='Close dialog'
                className='rounded-md text-[#78867c]'>
                <X className='size-4' />
              </Button>
            </div>
            <form
              onSubmit={saveCustomer}
              className='space-y-4 px-6 py-5'>
              <label className='block space-y-1.5 text-xs font-medium text-[#46594b]'>
                Full name
                <Input
                  name='username'
                  required
                  maxLength={80}
                  defaultValue={editingCustomer?.username}
                  className='h-10 rounded-lg text-sm'
                  placeholder='e.g. Meera Sharma'
                />
              </label>
              <label className='block space-y-1.5 text-xs font-medium text-[#46594b]'>
                Contact number
                <Input
                  name='contactNumber'
                  type='tel'
                  required
                  maxLength={10}
                  defaultValue={editingCustomer?.contactNumber}
                  pattern='.{1,10}'
                  title='Contact number must be 10 characters or fewer.'
                  className='h-10 rounded-lg text-sm'
                  placeholder='Up to 10 characters'
                />
              </label>
              <label className='block space-y-1.5 text-xs font-medium text-[#46594b]'>
                {editingCustomer ? 'New password (required by backend)' : 'Temporary password'}
                <Input
                  name='password'
                  type='password'
                  required
                  minLength={6}
                  className='h-10 rounded-lg text-sm'
                  placeholder='Set an initial password'
                />
              </label>
              <label className='block space-y-1.5 text-xs font-medium text-[#46594b]'>
                Billing cycle
                <select
                  name='billingCycle'
                  defaultValue={editingCustomer?.billingCycle ?? 'MONTHLY'}
                  className='h-10 w-full rounded-lg border border-[#dce5da] bg-white px-3 text-sm text-[#34473b] outline-none focus-visible:ring-2 focus-visible:ring-[#75a184]'>
                  <option value='DAILY'>Daily</option>
                  <option value='WEEKLY'>Weekly</option>
                  <option value='MONTHLY'>Monthly</option>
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
                  onClick={() => {
                    setDialogOpen(false)
                    setEditingCustomer(null)
                  }}
                  className='rounded-lg'>
                  Cancel
                </Button>
                <Button
                  type='submit'
                  disabled={pending}
                  className='rounded-lg bg-[#28664b] text-white hover:bg-[#1f553c]'>
                  {pending ? 'Saving...' : editingCustomer ? 'Save changes' : 'Create customer'}
                </Button>
              </div>
            </form>
          </section>
        </div>
      )}

      {deletingCustomer && (
        <div className='fixed inset-0 z-50 grid place-items-center bg-[#14251d]/35 p-4'>
          <section
            role='alertdialog'
            aria-modal='true'
            aria-labelledby='delete-customer-title'
            className='w-full max-w-md rounded-xl bg-white p-6 shadow-xl'>
            <h3
              id='delete-customer-title'
              className='font-heading text-lg font-semibold text-[#263b2f]'>
              Delete customer?
            </h3>
            <p className='mt-2 text-sm leading-6 text-[#78877c]'>
              This permanently removes {deletingCustomer.username} and cannot be undone.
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
                onClick={() => setDeletingCustomer(null)}
                className='rounded-lg'>
                Cancel
              </Button>
              <Button
                variant='destructive'
                disabled={pending}
                onClick={deleteCustomer}
                className='rounded-lg'>
                {pending ? 'Deleting...' : 'Delete customer'}
              </Button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
