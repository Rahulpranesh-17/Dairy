'use client'

import { useState } from 'react'
import type { FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Pencil, Plus, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { milkTypeOptions } from '../crud-definitions'
import type { CustomerSubscription } from './customer-types'

type GraphqlResponse<T> = { data?: T; errors?: { message: string }[] }
type SubscriptionInput = {
  customerId: string
  milkType: string
  deliverySession: string
  quantity: number
}

async function request<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const response = await fetch('/api/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables })
  })
  const result = (await response.json()) as GraphqlResponse<T>
  if (!response.ok || result.errors?.length || !result.data) {
    throw new Error(result.errors?.[0]?.message ?? 'The request could not be completed.')
  }
  return result.data
}

export default function CustomerSubscriptionManager({
  customerId,
  initialSubscriptions
}: {
  customerId: string
  initialSubscriptions: CustomerSubscription[]
}) {
  const router = useRouter()
  const [subscriptions, setSubscriptions] = useState(initialSubscriptions)
  const [editing, setEditing] = useState<CustomerSubscription | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  function openForm(subscription: CustomerSubscription | null = null) {
    setEditing(subscription)
    setFormOpen(true)
    setError('')
    setNotice('')
  }

  async function saveSubscription(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const subscription: SubscriptionInput = {
      customerId,
      milkType: String(formData.get('milkType') ?? ''),
      deliverySession: String(formData.get('deliverySession') ?? ''),
      quantity: Number(formData.get('quantity'))
    }

    if (!Number.isFinite(subscription.quantity) || subscription.quantity <= 0) {
      setError('Enter a quantity greater than zero.')
      return
    }

    setPending(true)
    setError('')
    setNotice('')
    try {
      if (editing) {
        const result = await request<{ updateSubscription: CustomerSubscription }>(
          `mutation UpdateMySubscription($id: ID!, $subscription: SubscriptionRequest!) {
            updateSubscription(id: $id, subscription: $subscription) {
              id milkType deliverySession quantity status
            }
          }`,
          { id: editing.id, subscription }
        )
        setSubscriptions(current => current.map(item => (item.id === editing.id ? result.updateSubscription : item)))
        setNotice('Subscription updated.')
      } else {
        const result = await request<{ saveSubscription: CustomerSubscription }>(
          `mutation AddMySubscription($subscription: SubscriptionRequest!) {
            saveSubscription(subscription: $subscription) {
              id milkType deliverySession quantity status
            }
          }`,
          { subscription }
        )
        setSubscriptions(current => [result.saveSubscription, ...current])
        setNotice('Subscription added.')
      }
      setFormOpen(false)
      setEditing(null)
      router.refresh()
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not save your subscription.')
    } finally {
      setPending(false)
    }
  }

  async function removeSubscription(subscription: CustomerSubscription) {
    if (!window.confirm('Remove this subscription?')) return
    setPending(true)
    setError('')
    setNotice('')
    try {
      await request<{ deleteSubscription: string }>(
        'mutation RemoveMySubscription($id: ID!) { deleteSubscription(id: $id) }',
        { id: subscription.id }
      )
      setSubscriptions(current => current.filter(item => item.id !== subscription.id))
      setNotice('Subscription removed.')
      router.refresh()
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not remove your subscription.')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className='mx-auto max-w-5xl space-y-6 px-5 py-8 md:px-8 md:py-10'>
      <header className='flex flex-col justify-between gap-4 sm:flex-row sm:items-end'>
        <div>
          <p className='text-xs font-semibold tracking-[0.14em] text-[#7d8b80] uppercase'>CUSTOMER WORKSPACE</p>
          <h1 className='font-heading mt-2 text-3xl font-semibold tracking-tight text-[#20352a]'>My subscriptions</h1>
          <p className='mt-2 text-sm leading-6 text-[#7a887e]'>
            Choose the products and delivery schedule you receive regularly.
          </p>
        </div>
        {!formOpen && (
          <Button
            onClick={() => openForm()}
            className='h-10 gap-2 rounded-lg bg-[#28664b] px-4 text-sm text-white hover:bg-[#1f553c]'>
            <Plus className='size-4' /> Add subscription
          </Button>
        )}
      </header>

      {(error || notice) && (
        <p
          role={error ? 'alert' : 'status'}
          className={`rounded-xl border px-4 py-3 text-sm ${error ? 'border-[#f1d7cd] bg-[#fff6f2] text-[#a34f39]' : 'border-[#dce9dc] bg-[#f3f8f1] text-[#3d7550]'}`}>
          {error || notice}
        </p>
      )}

      {formOpen && (
        <section className='rounded-2xl border border-[#e7ece6] bg-white p-5 shadow-sm sm:p-6'>
          <div className='flex items-start justify-between gap-3'>
            <div>
              <h2 className='font-heading text-xl font-semibold text-[#263b2f]'>
                {editing ? 'Update subscription' : 'Add subscription'}
              </h2>
              <p className='mt-1 text-sm text-[#7a887e]'>Set the product, quantity and delivery schedule.</p>
            </div>
            <Button
              type='button'
              variant='ghost'
              size='icon-sm'
              aria-label='Close subscription form'
              disabled={pending}
              onClick={() => {
                setFormOpen(false)
                setEditing(null)
                setError('')
              }}>
              <X className='size-4' />
            </Button>
          </div>
          <form
            key={editing?.id ?? 'new'}
            onSubmit={saveSubscription}
            className='mt-5 grid gap-4 sm:grid-cols-3'>
            <label className='space-y-2 text-sm font-medium text-[#45594a]'>
              Product
              <select
                name='milkType'
                required
                defaultValue={editing?.milkType ?? milkTypeOptions[0].value}
                disabled={pending}
                className='h-11 w-full rounded-xl border border-[#dce5da] bg-white px-3 text-sm'>
                {milkTypeOptions.map(option => (
                  <option
                    key={option.value}
                    value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label className='space-y-2 text-sm font-medium text-[#45594a]'>
              Delivery
              <select
                name='deliverySession'
                required
                defaultValue={editing?.deliverySession ?? 'MORNING'}
                disabled={pending}
                className='h-11 w-full rounded-xl border border-[#dce5da] bg-white px-3 text-sm'>
                <option value='MORNING'>Morning</option>
                <option value='EVENING'>Evening</option>
                <option value='BOTH'>Morning and evening</option>
              </select>
            </label>
            <label className='space-y-2 text-sm font-medium text-[#45594a]'>
              Quantity
              <Input
                name='quantity'
                type='number'
                required
                min='0.01'
                step='0.01'
                defaultValue={editing?.quantity ?? ''}
                disabled={pending}
                placeholder='e.g. 1.00'
                className='h-11 rounded-xl border-[#dce5da] px-3 text-sm'
              />
            </label>
            <div className='flex justify-end gap-2 border-t border-[#edf0ec] pt-4 sm:col-span-3'>
              <Button
                type='button'
                variant='outline'
                disabled={pending}
                onClick={() => {
                  setFormOpen(false)
                  setEditing(null)
                  setError('')
                }}
                className='rounded-lg'>
                Cancel
              </Button>
              <Button
                type='submit'
                disabled={pending}
                className='rounded-lg bg-[#28664b] px-4 text-white hover:bg-[#1f553c]'>
                {pending ? 'Saving...' : editing ? 'Save changes' : 'Add subscription'}
              </Button>
            </div>
          </form>
        </section>
      )}

      <section className='overflow-hidden rounded-2xl border border-[#e7ece6] bg-white shadow-sm'>
        <div className='border-b border-[#edf0ec] px-5 py-4 sm:px-6'>
          <h2 className='font-semibold text-[#34483a]'>Regular deliveries</h2>
        </div>
        <div className='divide-y divide-[#edf0ec]'>
          {subscriptions.map(subscription => (
            <article
              key={subscription.id}
              className='flex flex-col justify-between gap-4 px-5 py-4 sm:flex-row sm:items-center sm:px-6'>
              <div>
                <p className='font-medium text-[#34483a]'>
                  {milkTypeOptions.find(option => option.value === subscription.milkType)?.label ??
                    subscription.milkType}
                </p>
                <p className='mt-1 text-sm text-[#7a887e]'>
                  {subscription.deliverySession.toLowerCase().replaceAll('_', ' ')} · {subscription.quantity} ·{' '}
                  {subscription.status.toLowerCase()}
                </p>
              </div>
              <div className='flex gap-2'>
                <Button
                  type='button'
                  variant='outline'
                  disabled={pending || formOpen}
                  onClick={() => openForm(subscription)}
                  className='h-9 gap-2 rounded-lg border-[#dce5da]'>
                  <Pencil className='size-3.5' /> Edit
                </Button>
                <Button
                  type='button'
                  variant='outline'
                  disabled={pending || formOpen}
                  onClick={() => removeSubscription(subscription)}
                  className='h-9 gap-2 rounded-lg border-[#f1d7cd] text-[#a34f39] hover:bg-[#fff6f2]'>
                  <Trash2 className='size-3.5' /> Remove
                </Button>
              </div>
            </article>
          ))}
          {!subscriptions.length && (
            <p className='px-5 py-12 text-center text-sm text-[#7a887e]'>
              You do not have any subscriptions yet. Add one to set up a regular delivery.
            </p>
          )}
        </div>
      </section>
    </div>
  )
}
